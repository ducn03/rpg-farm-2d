class_name PlatformNode
extends Node2D

# Crisp cel-shaded 2D Anime / NRO-style Ground & Floating Stone/Grass Platforms
var width: float = 280.0
var height: float = 46.0
var is_ground: bool = false
var top_col: Color = Color("#6abf59")
var top_hi: Color = Color("#9ce079")
var rock_col: Color = Color("#6d6259")
var rock_dark: Color = Color("#463f3a")

func setup(w: float, h: float, ground: bool, t_col: Color, t_hi: Color, r_col: Color, r_dark: Color) -> void:
	width = w
	height = h
	is_ground = ground
	top_col = t_col
	top_hi = t_hi
	rock_col = r_col
	rock_dark = r_dark
	queue_redraw()

func _draw() -> void:
	var ink := Color("#1c1715")
	if is_ground:
		# Full bottom cliff under ground level (y=0 is walkable surface!)
		draw_rect(Rect2(0, 0, width, height), rock_col)
		draw_rect(Rect2(0, 40, width, height - 40), rock_dark)
		# Cel-shaded stone blocks along cliff face
		var x := 16.0
		while x < width - 40.0:
			var bw := 56.0 + fmod(x * 13.0, 44.0)
			draw_rect(Rect2(x, 26, bw, 22), rock_dark.lightened(0.08))
			draw_rect(Rect2(x + 14, 58, bw * 0.85, 24), rock_dark.darkened(0.15))
			x += bw + 18.0
		# Thick cel-shaded NRO grass/snow/basalt turf cap
		draw_rect(Rect2(0, 0, width, 20), top_col)
		draw_rect(Rect2(0, 0, width, 7), top_hi)
		# Crisp ink top line & scalloped turf edge
		draw_line(Vector2(0, 1), Vector2(width, 1), ink, 3.0)
		var gx := 0.0
		while gx < width:
			draw_circle(Vector2(gx + 14, 20), 10.0, top_col)
			gx += 26.0
		draw_line(Vector2(0, 22), Vector2(width, 22), Color(0, 0, 0, 0.28), 3.0)
	else:
		# Floating multi-tier Xianxia stone/turf island platform (NRO style!)
		var pts := PackedVector2Array([
			Vector2(10, 14),
			Vector2(width - 10, 14),
			Vector2(width - 24, height),
			Vector2(width * 0.65, height + 10),
			Vector2(width * 0.35, height + 8),
			Vector2(24, height),
		])
		draw_colored_polygon(pts, rock_dark)
		var inner_pts := PackedVector2Array([
			Vector2(14, 14),
			Vector2(width - 14, 14),
			Vector2(width - 28, height - 8),
			Vector2(28, height - 8),
		])
		draw_colored_polygon(inner_pts, rock_col)
		draw_polyline(pts, ink, 3.0, true)

		# Bright turf top surface
		draw_rect(Rect2(0, 0, width, 16), top_col)
		draw_rect(Rect2(2, 2, width - 4, 6), top_hi)
		draw_rect(Rect2(0, 0, width, 16), ink, false, 2.5)
		# Subtle overhanging turf lobes
		var gx := 12.0
		while gx < width - 12.0:
			draw_circle(Vector2(gx, 16), 7.5, top_col)
			gx += 22.0
