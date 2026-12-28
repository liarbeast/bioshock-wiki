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
-- Longer articles go first; a shorter one only fills an empty spot
local MIN_SIZE = 1500 -- bytes of wikitext

-- MediaWiki allows 99 slow lookups per page, and each picture is one
local MAX_TRIES = 12 -- articles per topic
local MAX_PICTURES = 4 -- per article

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

local function splitList( text )
	local list = {}
	for item in mw.text.gsplit( text or '', ',', true ) do
		item = mw.text.trim( item )
		if item ~= '' then
			table.insert( list, item )
		end
	end
	return list
end

local function shuffle( list )
	for i = #list, 2, -1 do
		local j = math.random( i )
		list[ i ], list[ j ] = list[ j ], list[ i ]
	end
	return list
end

-- Follows a redirect, because lists often link to one
local function getPage( name )
	local title = mw.title.new( name )
	if not title or title.namespace ~= 0 or title.isExternal then
		return nil
	end
	local content = title:getContent()
	local target = content and content:match( '^%s*#[Rr][Ee][Dd][Ii][Rr][Ee][Cc][Tt]%s*:?%s*%[%[([^%]|#]+)' )
	if target then
		title = mw.title.new( target )
		content = title and title.namespace == 0 and title:getContent()
	end
	if content then
		return title, content
	end
end

-- The articles that the overview pages of a topic link to, such as
-- "BioShock Characters" and "BioShock Infinite Characters"
local function getNames( topic, games )
	local names, seen = {}, {}
	for _, game in ipairs( games ) do
		local _, content = getPage( game .. ' ' .. topic )
		for name in ( content or '' ):gmatch( '%[%[([^%[%]|#{}]+)' ) do
			name = mw.text.trim( name )
			if not seen[ name ] then
				seen[ name ] = true
				table.insert( names, name )
			end
		end
	end
	return names
end

local function getArticle( name, topic )
	local title, content = getPage( name )
	-- The article has to be in a category of the topic itself, and overview
	-- pages don't count
	if not title or title.text:find( topic .. '$' ) or not content:find( '%[%[%s*[Cc]ategory:[^%]|]*' .. topic .. '%s*[%]|]' ) then
		return nil
	end
	local intro = getIntro( content )
	if not intro or mw.ustring.len( intro ) < MIN_TEXT then
		return nil
	end
	return { title = title.prefixedText, text = shorten( intro ), content = content, isLong = #content >= MIN_SIZE }
end

local function pickArticle( topic, games, used )
	local spare
	local tries = 0
	for _, name in ipairs( shuffle( getNames( topic, games ) ) ) do
		local article = getArticle( name, topic )
		if article and not used[ article.title ] and ( article.isLong or not spare ) then
			article.picture = getPicture( article.content )
			if article.picture and article.isLong then
				return article
			end
			spare = spare or ( article.picture and article )
			tries = tries + 1
			if tries == MAX_TRIES then
				break
			end
		end
	end
	return spare
end

local function tile( article )
	return string.format(
		'<div class="bw-tile bw-tile--large">[[File:%s|800px|link=|alt=]]\n<div>\n=== [[:%s|%s]] ===\n%s\n</div>\n</div>',
		article.picture, article.title, mw.text.nowiki( article.title ), mw.text.nowiki( article.text )
	)
end

function p.main( frame )
	local topics = splitList( frame.args.topics )
	local games = splitList( frame.args.games )
	local wanted = tonumber( frame.args.count ) or 2
	local tiles, used = {}, {}

	-- A new pick every day, at midnight UTC. Asking for the date also tells
	-- MediaWiki when to refresh the page.
	math.randomseed( tonumber( os.date( '!%Y%j' ) ) + ( tonumber( frame.args.seed ) or 0 ) )

	-- Each article comes from a different topic
	for _, topic in ipairs( shuffle( topics ) ) do
		local article = pickArticle( topic, games, used )
		if article then
			used[ article.title ] = true
			table.insert( tiles, tile( article ) )
			if #tiles == wanted then
				break
			end
		end
	end

	return '<div class="bw-grid">\n' .. table.concat( tiles, '\n' ) .. '\n</div>'
end

return p
