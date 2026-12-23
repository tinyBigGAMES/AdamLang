-- 1_hunters.lua: they come for you, the faster the longer you last.
-- Change a number, save, and look at the game: it is already playing by it.

name  = "hunters"
about = "they come for you"

count = 14          -- how many of them
size  = 9           -- how big
speed = 150         -- the fastest one goes
color = 0xff6f91    -- 0xRRGGBB
sky   = 0x0d1730

player_speed = 260
gems = 6

-- Asked for each of them, 60 times a second: which way to push?
--   x, y    where it is          vx, vy  how it moves
--   px, py  where you are        t       seconds since the start
--   i       its number, 1 .. count
function steer(x, y, vx, vy, px, py, t, i)
  local dx, dy = px - x, py - y
  local far = math.sqrt(dx * dx + dy * dy) + 1
  local push = 120 + math.min(t, 60) * 3
  -- each comes a little from the side, or they would all be one
  local side = (i % 2 == 0) and 0.5 or -0.5
  return (dx / far - dy / far * side) * push,
         (dy / far + dx / far * side) * push
end

-- What a gem is worth, by how many you have
function gem(total)
  return 10 + total
end

-- Your score after one of them touches you
function touched(score)
  return score // 2
end
