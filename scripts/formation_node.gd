class_name FormationNode
extends Node2D

const BAGUA_RUNES: PackedStringArray = ["乾", "坤", "震", "巽", "坎", "離", "艮", "兌"]

var radius: float = 135.0
var ring_color: Color = Color("#56d6b0")
var rot_speed: float = 0.45
var alpha_mult: float = 0.65
var life_left: float = -1.0 # < 0 means permanent
var max_life: float = 1.0
var _angle: float = 0.0

func setup(r: float, col: Color, speed: float = 0.45, alpha: float = 0.65, duration: float = -1.0) -> void:
	radius = r
	ring_color = col
	rot_speed = speed
	alpha_mult = alpha
	life_left = duration
	max_life = maxf(duration, 0.01)
	scale = Vector2(1.0, 0.58) # 2.5D oblique ground perspective!
	z_index = -5

func _process(delta: float) -> void:
	_angle += rot_speed * delta
	if life_left > 0.0:
		life_left -= delta
		if life_left <= 0.0:
			queue_free()
			return
	queue_redraw()

func _draw() -> void:
	var fade := 1.0
	if life_left > 0.0:
		fade = clampf((life_left / max_life) * 2.2, 0.0, 1.0)
	var a := alpha_mult * fade
	var fill_col := Color(ring_color.r, ring_color.g, ring_color.b, a * 0.14)
	var line_col := Color(ring_color.r, ring_color.g, ring_color.b, a)

	draw_circle(Vector2.ZERO, radius, fill_col)
	draw_arc(Vector2.ZERO, radius, 0.0, TAU, 56, line_col, 2.2, true)
	draw_arc(Vector2.ZERO, radius * 0.88, 0.0, TAU, 48, line_col, 1.8, true)
	draw_arc(Vector2.ZERO, radius * 0.42, 0.0, TAU, 36, line_col, 1.8, true)

	# Rotating sacred octagram squares
	for p in range(2):
		var pts := PackedVector2Array()
		for i in range(5):
			var ang := _angle + (float(i) / 4.0) * TAU + float(p) * (PI / 4.0)
			pts.append(Vector2(cos(ang), sin(ang)) * (radius * 0.86))
		draw_polyline(pts, line_col, 1.8, true)

	# Crossed ley lines
	for i in range(4):
		var ang := _angle + (float(i) / 4.0) * PI
		var v := Vector2(cos(ang), sin(ang)) * (radius * 0.88)
		draw_line(v, -v, line_col, 1.4, true)

	# 8 Rune Medallions
	var font := ThemeDB.fallback_font
	var fsize := maxi(13, int(radius * 0.14))
	for i in range(8):
		var ang := _angle + (float(i) / 8.0) * TAU
		var center := Vector2(cos(ang), sin(ang)) * (radius * 0.68)
		draw_arc(center, radius * 0.13, 0.0, TAU, 20, line_col, 1.6, true)
		if font != null:
			draw_string(font, center + Vector2(-fsize * 0.45, fsize * 0.35), BAGUA_RUNES[i], HORIZONTAL_ALIGNMENT_CENTER, -1, fsize, line_col)
