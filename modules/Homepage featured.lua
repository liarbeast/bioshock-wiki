-- Picks random articles for the homepage and shows each one as a large tile:
-- a picture and the first lines of text, both taken from the article itself.
-- Used by Template:Homepage featured, which also holds the settings.
local p = {}

-- An article is only picked if it has a picture that fills a tile
local MIN_WIDTH = 600
local MIN_RATIO = 1.2 -- width divided by height
-- and an introduction that is worth showing
local MIN_TEXT = 60
local MAX_TEXT = 170
-- Longer articles go first; shorter ones only fill an empty spot
local MIN_SIZE = 3000 -- bytes of wikitext

-- Looking up pages is slow, so MediaWiki allows a limited number per page
local MAX_TRIES = 90
local MAX_PICTURES = 4

-- "1-50, 80-90" becomes a list of ranges
local function parseRanges( text )
	local ranges, total = {}, 0
	for first, last in string.gmatch( text or '', '(%d+)%s*%-%s*(%d+)' ) do
		first, last = tonumber( first ), tonumber( last )
		if last >= first then
			table.insert( ranges, { first = first, size = last - first + 1 } )
			total = total + last - first + 1
		end
	end
	return ranges, total
end

local function randomId( ranges, total )
	local n = math.random( total ) - 1
	for _, range in ipairs( ranges ) do
		if n < range.size then
			return range.first + n
		end
		n = n - range.size
	end
end

-- The first paragraph that has the subject in bold, as plain text
local function getIntro( content )
	local text = content:gsub( '<!%-%-.-%-%->', '' )
	text = ( '\n' .. text ):gsub( '\n==.*$', '' )
	text = text:gsub( '<ref[^>]*/>', '' ):gsub( '<ref.-</ref>', '' )
	text = text:gsub( '%b{}', '\1' )
	text = text:gsub( '%[%[%s*[Ff]ile:[^%[%]]*%]%]', '' )
	text = text:gsub( '%b[]', function ( link )
		if link:find( '^%[%[%s*[Ff]ile:' ) or link:find( '^%[%[%s*[Ii]mage:' ) or link:find( '^%[%[%s*[Cc]ategory:' ) then
			return ''
		end
	end )

	for line in text:gmatch( '[^\n]+' ) do
		if line:find( "'''", 1, true ) and not line:find( '^[%s\1]*[:*#|{!;]' ) then
			-- Brackets around a template would be left empty or half filled
			line = line:gsub( '%s*%b()', function ( part )
				return part:find( '\1', 1, true ) and '' or nil
			end )
			-- Any other template can be part of the sentence
			if line:gsub( '^[%s\1]+', '' ):gsub( '[%s\1]+$', '' ):find( '\1', 1, true ) then
				return nil
			end
			line = line:gsub( '\1', '' )
			line = line:gsub( '%[%[[^%[%]|]*|([^%[%]]*)%]%]', '%1' )
			line = line:gsub( '%[%[:?([^%[%]]*)%]%]', '%1' )
			line = line:gsub( '%[%a+://%S+%s*([^%]]*)%]', '%1' )
			line = line:gsub( '<[^>]*>', '' ):gsub( "''+", '' )
			line = mw.text.decode( line, true ):gsub( '%s+', ' ' )
			return mw.text.trim( line )
		end
	end
end

-- Whole sentences if they fit, otherwise cut off after a word
local function shorten( text )
	if mw.ustring.len( text ) <= MAX_TEXT then
		return text
	end
	local cut = mw.ustring.sub( text, 1, MAX_TEXT )
	local sentence = cut:match( '^(.*%l%l%.) %u' )
	if sentence and mw.ustring.len( sentence ) >= MIN_TEXT then
		return sentence
	end
	return ( cut:gsub( '%s+%S*$', '' ):gsub( '%s*%([^)]*$', '' ):gsub( '[%s.,;:%-]+$', '' ) ) .. '…'
end

-- The first picture in the article that is large and wide enough
local function getPicture( content )
	local names, seen = {}, {}
	-- One pattern for [[File:…]], infoboxes (image = …) and galleries
	for name in content:gmatch( '[:=\n]%s*([^%[%]{}|<>=:\n]+%.%a+)' ) do
		local lower = name:lower()
		local isPhoto = lower:find( '%.jpe?g$' ) or lower:find( '%.png$' )
		local isPlain = lower:find( 'logo', 1, true ) or lower:find( 'map', 1, true )
		if isPhoto and not isPlain and not seen[ name ] then
			seen[ name ] = true
			table.insert( names, name )
		end
	end
	for i = 1, math.min( #names, MAX_PICTURES ) do
		local title = mw.title.new( names[ i ], 'File' )
		local file = title and title.file
		if file and file.exists and file.width >= MIN_WIDTH and file.width >= file.height * MIN_RATIO then
			return title.text
		end
	end
end

local function getArticle( id, needsSpare )
	local title = mw.title.new( id )
	if not title or title.namespace ~= 0 or title.isRedirect then
		return nil
	end
	local content = title:getContent()
	if not content or content:find( '{{%s*[Dd]isambig' ) then
		return nil
	end
	local isLong = #content >= MIN_SIZE
	if not isLong and not needsSpare then
		return nil
	end
	local intro = getIntro( content )
	if not intro or mw.ustring.len( intro ) < MIN_TEXT then
		return nil
	end
	local picture = getPicture( content )
	if not picture then
		return nil
	end
	return { title = title.prefixedText, text = shorten( intro ), picture = picture, isLong = isLong }
end

local function tile( article )
	return string.format(
		'<div class="bw-tile bw-tile--large">[[File:%s|800px|link=|alt=]]\n<div>\n=== [[:%s|%s]] ===\n%s\n</div>\n</div>',
		article.picture, article.title, mw.text.nowiki( article.title ), mw.text.nowiki( article.text )
	)
end

function p.main( frame )
	local ranges, total = parseRanges( frame.args.pages )
	local wanted = tonumber( frame.args.count ) or 2
	local tiles, spares, used = {}, {}, {}
	if total == 0 then
		return ''
	end

	-- A new pick every hour. Asking for the hour also tells MediaWiki to
	-- refresh the page that often.
	math.randomseed( tonumber( os.date( '!%j' ) ) * 24 + tonumber( os.date( '!%H' ) ) + ( tonumber( frame.args.seed ) or 0 ) )

	for _ = 1, MAX_TRIES do
		local id = randomId( ranges, total )
		if not used[ id ] then
			used[ id ] = true
			-- pcall: past MediaWiki's limit, stop quietly instead of showing an error
			local ok, article = pcall( getArticle, id, #spares < wanted )
			if not ok then
				break
			end
			if article and not article.isLong then
				table.insert( spares, tile( article ) )
			elseif article then
				table.insert( tiles, tile( article ) )
				if #tiles == wanted then
					break
				end
			end
		end
	end

	while #tiles < wanted and #spares > 0 do
		table.insert( tiles, table.remove( spares, 1 ) )
	end

	return '<div class="bw-grid">\n' .. table.concat( tiles, '\n' ) .. '\n</div>'
end

return p
