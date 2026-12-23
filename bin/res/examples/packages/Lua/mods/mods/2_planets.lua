-- 2_planets.lua: they do not care about you. They go round the middle,
-- and the gems are where the traffic is.

name  = "planets"
about = "mind the traffic"

count = 40
size  = 7
speed = 420
color = 0xf4c24f
sky   = 0x1a1230

player_speed = 230
gems = 10

-- A pull to the middle and a push along the way round: rings, more or less
function steer(x, y, vx, vy, px, py, t, i)
  local cx, cy = W / 2, H / 2
  local dx, dy = cx - x, cy - y
  local far = math.sqrt(dx * dx + dy * dy) + 1
  local ring = 60 + (i % 5) * 52
  local pull = (far - ring) * 9
  local round = 130 + ring * 0.9
  return dx / far * pull + (-dy / far * round - vx) * 4,
         dy / far * pull + (dx / far * round - vy) * 4
end

-- Every ring its own shade: a script may color each one
function tint(i, t)
  local shades = { 0xf4c24f, 0xff9f6b, 0xff6f91, 0xa597ff, 0x3bd8ff }
  return shades[i % 5 + 1]
end

function gem(total)
  return 25
end

function touched(score)
  return score - 50
end
