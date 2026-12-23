-- 3_fireflies.lua: shy ones. They drift, blink and flee from you;
-- touching one is worth more than any gem.

name  = "fireflies"
about = "catch them if you can"

count = 26
size  = 6
speed = 235
color = 0xb9f27c
sky   = 0x0a1f1c

player_speed = 300
gems = 3

function steer(x, y, vx, vy, px, py, t, i)
  -- a slow wander, each at its own beat
  local ax = math.sin(t * 0.9 + i * 1.7) * 90 - vx * 0.8
  local ay = math.cos(t * 1.1 + i * 2.3) * 90 - vy * 0.8
  local dx, dy = x - px, y - py
  local far = math.sqrt(dx * dx + dy * dy) + 1
  if far < 130 then
    ax = ax + dx / far * 900
    ay = ay + dy / far * 900
  end
  return ax, ay
end

function tint(i, t)
  local glow = 0.35 + 0.65 * math.abs(math.sin(t * 1.3 + i))
  local r, g, b = 0xb9 * glow, 0xf2 * glow, 0x7c * glow
  return (r // 1 | 0) << 16 | (g // 1 | 0) << 8 | (b // 1 | 0)
end

function gem(total)
  return 5
end

function touched(score)
  return score + 100
end
