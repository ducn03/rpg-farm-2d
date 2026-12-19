class_name AnimeFx
extends Node2D

# Crisp GPU-drawn 2D Anime Cel-Shaded VFX (NRO / Xianxia energy arcs, lightning, falling swords, shockwaves!)
var kind: String = "slash"
var col: Color = Color("#5eead4")
var dir_sign: float = 1.0
var radius: float = 100.0
var elapsed: float = 0.0
var duration: float = 0.35

static func spawn(parent: Node, fx_kind: String, pos: Vector2, fx_col: Color, facing: float = 1.0, r: float = 95.0, dur: float = 0.34) -> AnimeFx:
	var fx := AnimeFx.new()
	fx.kind = fx_kind
	fx.position = pos
	fx.col = fx_col
	fx.dir_sign = facing
	fx.radius = r
	fx.duration = dur
	fx.z_index = 35
	parent.add_child(fx)
	return fx

func _process(delta: float) -> void:
	elapsed += delta
	if elapsed >= duration:
		queue_free()
		return
	queue_redraw()

func _draw() -> void:
	var t := clampf(elapsed / duration, 0.0, 1.0)
	var fade := 1.0 - t
	var core := Color(1.0, 1.0, 1.0, fade)
	var glow := Color(col.r, col.g, col.b, fade * 0.85)
	var outer := Color(col.r, col.g, col.b, fade * 0.35)

	match kind:
		"slash":
			# Wide glowing anime crescent sword slash!
			var r := radius * (0.72 + t * 0.38)
			var start_a := (-1.15 if dir_sign > 0 else PI - 1.15)
			var end_a := (1.15 if dir_sign > 0 else PI + 1.15)
			draw_arc(Vector2.ZERO, r, start_a, end_a, 24, outer, 26.0 * fade, true)
			draw_arc(Vector2.ZERO, r, start_a, end_a, 24, glow, 14.0 * fade, true)
			draw_arc(Vector2.ZERO, r * 0.96, start_a + 0.15, end_a - 0.15, 20, core, 5.5 * fade, true)

		"burst":
			var r := radius * (0.25 + t * 0.85)
			draw_circle(Vector2.ZERO, r, Color(col.r, col.g, col.b, fade * 0.28))
			draw_arc(Vector2.ZERO, r, 0.0, TAU, 36, glow, 10.0 * fade, true)
			draw_arc(Vector2.ZERO, r * 0.72, 0.0, TAU, 28, core, 4.0 * fade, true)
			# Anime starburst rays
			for i in range(8):
				var a := (float(i) / 8.0) * TAU + t * 0.6
				var p1 := Vector2(cos(a), sin(a)) * (r * 0.35)
				var p2 := Vector2(cos(a), sin(a)) * (r * 1.2)
				draw_line(p1, p2, core, 4.0 * fade, true)

		"lightning":
			# Jagged sky-to-ground Heavenly Tribulation bolt!
			var pts := PackedVector2Array()
			var segs := 9
			for i in range(segs + 1):
				var frac := float(i) / float(segs)
				var jitter := 0.0 if (i == 0 or i == segs) else sin(float(i) * 12.7 + elapsed * 30.0) * 26.0
				pts.append(Vector2(jitter, -420.0 * (1.0 - frac)))
			draw_polyline(pts, outer, 22.0 * fade, true)
			draw_polyline(pts, glow, 10.0 * fade, true)
			draw_polyline(pts, core, 4.5 * fade, true)
			draw_circle(Vector2.ZERO, 44.0 * (0.4 + t * 0.7), Color(col.r, col.g, col.b, fade * 0.45))

		"falling_sword":
			# Giant luminous anime Spirit Sword plunging from heaven!
			var y_off := -260.0 * maxf(0.0, 1.0 - t * 2.6)
			var pts := PackedVector2Array([
				Vector2(0, y_off),
				Vector2(-10, y_off - 30),
				Vector2(-7, y_off - 125),
				Vector2(7, y_off - 125),
				Vector2(10, y_off - 30),
			])
			draw_colored_polygon(pts, glow)
			var inner := PackedVector2Array([
				Vector2(0, y_off - 6),
				Vector2(-4, y_off - 32),
				Vector2(-3, y_off - 118),
				Vector2(3, y_off - 118),
				Vector2(4, y_off - 32),
			])
			draw_colored_polygon(inner, core)
			# Sword crossguard
			draw_line(Vector2(-22, y_off - 122), Vector2(22, y_off - 122), glow, 6.0, true)
			draw_line(Vector2(0, y_off - 122), Vector2(0, y_off - 150), glow, 6.0, true)
			if t > 0.35:
				var imp := (t - 0.35) / 0.65
				draw_arc(Vector2.ZERO, 42.0 * imp, 0.0, TAU, 20, glow, 5.0 * (1.0 - imp), true)

		"flame_pillar":
			var h := 210.0 * minf(1.0, t * 3.0)
			var w := 36.0 * fade + 10.0
			draw_rect(Rect2(-w * 0.75, -h, w * 1.5, h), outer)
			draw_rect(Rect2(-w * 0.45, -h * 0.92, w * 0.9, h * 0.92), glow)
			draw_rect(Rect2(-w * 0.2, -h * 0.82, w * 0.4, h * 0.82), core)

		"tornado":
			for i in range(6):
				var yy := -float(i) * 32.0 - 16.0
				var rw := 36.0 + float(i) * 18.0
				var x_sway := sin(elapsed * 22.0 + float(i) * 1.1) * 16.0
				draw_arc(Vector2(x_sway, yy), rw, 0.0, TAU, 24, glow, 7.0 * fade, true)
				draw_arc(Vector2(x_sway, yy), rw * 0.7, 0.2, PI + 0.4, 16, core, 3.5 * fade, true)

		"dust":
			for i in range(4):
				var dx := (float(i) - 1.5) * 14.0 * (0.4 + t)
				draw_circle(Vector2(dx, -6.0 * t), (8.0 - t * 5.0), Color(0.95, 0.95, 0.92, fade * 0.55))
