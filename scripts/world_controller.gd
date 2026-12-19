class_name WorldController
extends Node2D

signal state_changed
signal toast_emitted(msg: String, tone: String)
signal interact_elder_requested

const GROUND_Y: float = 615.0
const GRAVITY: float = 1520.0
const JUMP_VELOCITY: float = -650.0
const MOVE_SPEED: float = 340.0
const FLY_SPEED: float = 450.0

const ENEMY_TEXTURES: Dictionary = {
	"wolf": "res://assets/hd/mob_wolf.png",
	"cultivator": "res://assets/hd/mob_cultivator.png",
	"boss_fox": "res://assets/hd/boss_fox.png",
	"boss_dragon": "res://assets/hd/boss_dragon.png",
}

@onready var cam: Camera2D = $Camera2D

var bg_layer: CanvasLayer
var bg_sprite: Sprite2D
var world_back: Node2D
var actor_layer: Node2D
var vfx_layer: Node2D
var weather_particles: CPUParticles2D

var logged_in: bool = false
var paused: bool = false
var elapsed_time: float = 0.0
var shake_amount: float = 0.0

var account: Dictionary = {}
var stats: Dictionary = {"max_hp": 140, "max_mp": 90, "atk": 16, "def": 4}
var current_map_id: String = "thanhvan"

# Player runtime state (2D Side-View NRO Platformer!)
var hero_root: Node2D
var hero_visual: Node2D
var hero_sprite: Sprite2D
var hero_shadow: Polygon2D
var hero_fly_sword: Node2D
var hero_aura: Node2D
var hero_formation: FormationNode
var hero_name_lbl: Label
var hero_realm_lbl: Label
var orbit_swords: Array[Sprite2D] = []

var player_pos: Vector2 = Vector2(280.0, GROUND_Y)
var player_vel: Vector2 = Vector2.ZERO
var player_facing: int = 1 # 1=right, -1=left
var on_ground: bool = true
var drop_through_timer: float = 0.0
var jump_was_pressed: bool = false
var down_was_pressed: bool = false
var player_flying: bool = false
var player_charging: bool = false
var player_auto_farm: bool = false
var player_ascend_timer: float = 0.0
var player_invuln_timer: float = 0.0
var player_attack_anim: float = 0.0
var player_hp: float = 140.0
var player_mp: float = 90.0
var skill_cds: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]

# Map runtime entities
var platforms: Array[Dictionary] = []
var enemies: Array[Dictionary] = []
var projectiles: Array[Dictionary] = []
var loot_drops: Array[Dictionary] = []
var floating_texts: Array[Dictionary] = []
var target_enemy_uid: int = -1
var _next_uid: int = 1
var _respawn_timer: float = 0.0
var _boss_respawn_timer: float = 0.0
var _autosave_timer: float = 0.0
var _dust_timer: float = 0.0

func _ready() -> void:
	# Parallax HD Anime Background Layer (behind everything!)
	bg_layer = CanvasLayer.new()
	bg_layer.layer = -10
	add_child(bg_layer)

	bg_sprite = Sprite2D.new()
	bg_sprite.centered = false
	bg_layer.add_child(bg_sprite)

	world_back = Node2D.new()
	world_back.z_index = -5
	add_child(world_back)

	actor_layer = Node2D.new()
	actor_layer.z_index = 10
	add_child(actor_layer)

	vfx_layer = Node2D.new()
	vfx_layer.z_index = 30
	add_child(vfx_layer)

	weather_particles = CPUParticles2D.new()
	weather_particles.z_index = 45
	weather_particles.amount = 42
	weather_particles.lifetime = 5.5
	weather_particles.preprocess = 3.0
	weather_particles.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	weather_particles.emission_rect_extents = Vector2(760, 20)
	weather_particles.direction = Vector2(-0.2, 1.0)
	weather_particles.spread = 18.0
	weather_particles.gravity = Vector2(0, 12)
	weather_particles.initial_velocity_min = 42.0
	weather_particles.initial_velocity_max = 88.0
	weather_particles.scale_amount_min = 2.5
	weather_particles.scale_amount_max = 5.0
	add_child(weather_particles)

	_build_hero_nodes()
	load_map("thanhvan", false)

func _build_hero_nodes() -> void:
	hero_root = Node2D.new()
	hero_root.position = player_pos
	hero_root.z_index = 18
	actor_layer.add_child(hero_root)

	# Ground ellipse shadow (fades when jumping/flying high!)
	hero_shadow = Polygon2D.new()
	var pts := PackedVector2Array()
	for i in range(18):
		var a := (float(i) / 18.0) * TAU
		pts.append(Vector2(cos(a) * 34.0, sin(a) * 9.0))
	hero_shadow.polygon = pts
	hero_shadow.color = Color(0.05, 0.06, 0.08, 0.42)
	hero_root.add_child(hero_shadow)

	# Glowing Xianxia Formation under feet when Charging Ki / Ascending
	hero_formation = FormationNode.new()
	hero_formation.setup(125.0, Color("#56d6b0"), 1.6, 0.86)
	hero_formation.visible = false
	hero_root.add_child(hero_formation)

	# Visual pivot (handles flip, jump squash/stretch, run lean & attack lunge!)
	hero_visual = Node2D.new()
	hero_root.add_child(hero_visual)

	# NRO-Style Glowing Ki Flame Aura behind character
	hero_aura = Node2D.new()
	hero_aura.visible = false
	hero_visual.add_child(hero_aura)
	var aura_poly := Polygon2D.new()
	aura_poly.polygon = PackedVector2Array([
		Vector2(-44, 0), Vector2(-56, -45), Vector2(-36, -98), Vector2(-18, -142),
		Vector2(0, -168), Vector2(22, -138), Vector2(40, -96), Vector2(56, -42), Vector2(44, 0),
	])
	aura_poly.color = Color(0.36, 0.92, 0.83, 0.35)
	hero_aura.add_child(aura_poly)

	# Glowing Flying Spirit Sword horizontally beneath boots when Ngự Kiếm Phi Hành!
	hero_fly_sword = Node2D.new()
	hero_fly_sword.visible = false
	hero_visual.add_child(hero_fly_sword)
	var sw_glow := Polygon2D.new()
	sw_glow.polygon = PackedVector2Array([Vector2(-68, 4), Vector2(-46, -5), Vector2(62, -5), Vector2(88, 2), Vector2(62, 10), Vector2(-46, 10)])
	sw_glow.color = Color(0.35, 0.92, 1.0, 0.55)
	hero_fly_sword.add_child(sw_glow)
	var sw_core := Polygon2D.new()
	sw_core.polygon = PackedVector2Array([Vector2(-56, 3), Vector2(-40, -2), Vector2(58, -2), Vector2(78, 2), Vector2(58, 6), Vector2(-40, 6)])
	sw_core.color = Color(0.95, 0.99, 1.0, 0.95)
	hero_fly_sword.add_child(sw_core)

	# Crisp HD Anime Xianxia Cultivator Sprite (~140px tall on screen, razor sharp!)
	hero_sprite = Sprite2D.new()
	hero_sprite.texture = load("res://assets/hd/hero_tien.png")
	hero_sprite.scale = Vector2(0.42, 0.42)
	hero_sprite.position = Vector2(0, -68)
	hero_visual.add_child(hero_sprite)

	# Nameplate & Realm above head
	hero_name_lbl = Label.new()
	hero_name_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hero_name_lbl.position = Vector2(-110, -162)
	hero_name_lbl.size = Vector2(220, 22)
	hero_name_lbl.add_theme_font_size_override("font_size", 14)
	hero_name_lbl.add_theme_color_override("font_color", Color.WHITE)
	hero_name_lbl.add_theme_color_override("font_outline_color", Color("#140d0a"))
	hero_name_lbl.add_theme_constant_override("outline_size", 4)
	hero_root.add_child(hero_name_lbl)

	hero_realm_lbl = Label.new()
	hero_realm_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hero_realm_lbl.position = Vector2(-120, -180)
	hero_realm_lbl.size = Vector2(240, 20)
	hero_realm_lbl.add_theme_font_size_override("font_size", 12)
	hero_realm_lbl.add_theme_color_override("font_outline_color", Color("#140d0a"))
	hero_realm_lbl.add_theme_constant_override("outline_size", 4)
	hero_root.add_child(hero_realm_lbl)

func load_account(acc: Dictionary) -> void:
	account = acc.duplicate(true)
	logged_in = true
	paused = false
	stats = GameData.compute_stats(account)
	player_hp = float(stats["max_hp"])
	player_mp = float(stats["max_mp"])
	player_flying = false
	player_charging = false
	player_auto_farm = false
	player_ascend_timer = 0.0
	skill_cds = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]

	var pdef: Dictionary = GameData.get_path_def(String(account["path"]))
	hero_sprite.texture = load(String(pdef["sprite"]))
	_refresh_hero_visuals()
	load_map(String(account.get("map_id", "thanhvan")), true)
	toast_emitted.emit("Chào mừng Đạo Hữu %s nhập thế! (W nhảy · W lần 2/Space bay · S tụt bậc)" % String(account["character_name"]), "gold")
	state_changed.emit()

func logout() -> void:
	save_now()
	logged_in = false
	paused = false
	player_auto_farm = false
	player_charging = false
	player_flying = false
	load_map("thanhvan", false)
	state_changed.emit()

func save_now() -> void:
	if not logged_in or account.is_empty():
		return
	account["map_id"] = current_map_id
	SaveManager.upsert_account(account)

func _refresh_hero_visuals() -> void:
	if account.is_empty():
		return
	var realm: Dictionary = GameData.get_realm(int(account["realm_index"]))
	var pdef: Dictionary = GameData.get_path_def(String(account["path"]))
	hero_name_lbl.text = String(account["character_name"])
	hero_realm_lbl.text = "[%s · %s]" % [String(realm["short"]), String(pdef["name"])]
	hero_realm_lbl.add_theme_color_override("font_color", realm["color"])

	var equip: Dictionary = account.get("equipment", {})
	var wpn_id := String(equip.get("weapon", ""))
	if wpn_id == "":
		wpn_id = String(pdef["default_wpn"])
	var wpn_tex: Texture2D = load("res://assets/na/items/%s.png" % wpn_id)

	for sw in orbit_swords:
		sw.queue_free()
	orbit_swords.clear()
	var count: int = int(realm["swords"]) + (3 if player_ascend_timer > 0.0 else 0)
	if wpn_tex != null:
		for i in range(count):
			var sw := Sprite2D.new()
			sw.texture = wpn_tex
			sw.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
			sw.scale = Vector2(1.45, 1.45)
			sw.modulate = Color(1.0, 1.0, 1.0, 0.92)
			hero_root.add_child(sw)
			orbit_swords.append(sw)

func load_map(map_id: String, show_hero: bool = true) -> void:
	if not GameData.MAPS.has(map_id):
		map_id = "thanhvan"
	current_map_id = map_id
	var mdef: Dictionary = GameData.MAPS[map_id]
	var mw: float = float(mdef["width"])
	var biome: String = String(mdef["biome"])

	for c in world_back.get_children():
		c.queue_free()
	for c in actor_layer.get_children():
		if c != hero_root:
			c.queue_free()
	for c in vfx_layer.get_children():
		c.queue_free()

	platforms.clear()
	enemies.clear()
	projectiles.clear()
	loot_drops.clear()
	floating_texts.clear()
	target_enemy_uid = -1

	# 1. Load HD 16:9 NRO-Style Anime Background (scaled cleanly with horizontal parallax!)
	var bg_tex: Texture2D = load(String(mdef["bg"]))
	bg_sprite.texture = bg_tex
	if bg_tex != null:
		var tsize := bg_tex.get_size()
		var scale_y := 760.0 / maxf(1.0, tsize.y)
		var sc := maxf(scale_y, 1720.0 / maxf(1.0, tsize.x))
		bg_sprite.scale = Vector2(sc, sc)

	# 2. Build NRO-Style Sculpted Ground & Floating Multi-Tier Stone Platforms
	var ground := PlatformNode.new()
	ground.position = Vector2(0.0, GROUND_Y)
	ground.setup(mw, 180.0, true, mdef["top_col"], mdef["top_hi"], mdef["rock_col"], mdef["rock_dark"])
	world_back.add_child(ground)

	for p in mdef["platforms"]:
		var px := float(p["x"])
		var py := float(p["y"])
		var pw := float(p["w"])
		var pnode := PlatformNode.new()
		pnode.position = Vector2(px, py)
		pnode.setup(pw, 36.0, false, mdef["top_col"], mdef["top_hi"], mdef["rock_col"], mdef["rock_dark"])
		world_back.add_child(pnode)
		platforms.append({"x": px, "y": py, "w": pw})

	# 3. Safe Sanctuary Formation & Mặc Lão NPC (Thanh Vân Tông)
	if mdef.has("npc"):
		var npc: Dictionary = mdef["npc"]
		var nx := float(npc["x"])
		var form := FormationNode.new()
		form.position = Vector2(nx, GROUND_Y + 2.0)
		form.setup(140.0, Color("#56d6b0"), 0.4, 0.58)
		world_back.add_child(form)
		_spawn_elder_npc(Vector2(nx, GROUND_Y), String(npc["name"]))

	# 4. NRO-Style Glowing Warp Pillars at Map Left/Right Edges
	for pt in mdef["portals"]:
		_spawn_warp_portal(Vector2(float(pt["x"]), GROUND_Y), String(pt["label"]))

	# 5. Spawn Ground/Platform Enemies & Mid-Air Hovering Boss!
	for i in range(8):
		_spawn_random_enemy(mdef, i)
	_spawn_boss(mdef)

	# 6. Ambient Weather Particles
	weather_particles.emitting = biome in ["snow", "bamboo", "volcano"]
	if biome == "snow":
		weather_particles.color = Color(1.0, 1.0, 1.0, 0.9)
		weather_particles.direction = Vector2(-0.2, 1.0)
		weather_particles.gravity = Vector2(0, 14)
	elif biome == "bamboo":
		weather_particles.color = Color(1.0, 0.78, 0.86, 0.88)
		weather_particles.direction = Vector2(-0.4, 1.0)
		weather_particles.gravity = Vector2(0, 10)
	elif biome == "volcano":
		weather_particles.color = Color(1.0, 0.65, 0.25, 0.9)
		weather_particles.direction = Vector2(0.1, -1.0)
		weather_particles.gravity = Vector2(0, -18)

	# Place Hero cleanly on ground (hide live actors/mobs behind the Title Screen for a spotless backdrop!)
	actor_layer.visible = show_hero
	hero_root.visible = show_hero
	player_pos = Vector2(240.0 if map_id == "thanhvan" else 220.0, GROUND_Y)
	player_vel = Vector2.ZERO
	on_ground = true
	player_flying = false
	hero_root.position = player_pos

	cam.limit_left = 0
	cam.limit_top = 0
	cam.limit_right = int(mw)
	cam.limit_bottom = 740
	cam.position = Vector2(player_pos.x, 380.0)
	state_changed.emit()

func _spawn_elder_npc(pos: Vector2, npc_name: String) -> void:
	var n := Node2D.new()
	n.position = pos
	n.z_index = 14
	actor_layer.add_child(n)

	var sh := Polygon2D.new()
	var pts := PackedVector2Array()
	for i in range(14):
		var a := (float(i) / 14.0) * TAU
		pts.append(Vector2(cos(a) * 32.0, sin(a) * 8.0))
	sh.polygon = pts
	sh.color = Color(0.05, 0.06, 0.08, 0.4)
	n.add_child(sh)

	var spr := Sprite2D.new()
	spr.texture = load("res://assets/hd/npc_elder.png")
	spr.scale = Vector2(0.42, 0.42)
	spr.position = Vector2(0, -68)
	n.add_child(spr)

	var lbl := Label.new()
	lbl.text = npc_name + "\n[E] Mở Tiên Bảo Các"
	lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl.position = Vector2(-115, -172)
	lbl.size = Vector2(230, 38)
	lbl.add_theme_font_size_override("font_size", 13)
	lbl.add_theme_color_override("font_color", Color("#fde047"))
	lbl.add_theme_color_override("font_outline_color", Color("#140d0a"))
	lbl.add_theme_constant_override("outline_size", 4)
	n.add_child(lbl)

func _spawn_warp_portal(pos: Vector2, label: String) -> void:
	var p := Node2D.new()
	p.position = pos
	world_back.add_child(p)

	var beam := ColorRect.new()
	beam.color = Color(0.32, 0.88, 0.78, 0.28)
	beam.position = Vector2(-36, -185)
	beam.size = Vector2(72, 185)
	p.add_child(beam)

	var core := ColorRect.new()
	core.color = Color(0.75, 0.98, 0.94, 0.48)
	core.position = Vector2(-14, -180)
	core.size = Vector2(28, 180)
	p.add_child(core)

	var form := FormationNode.new()
	form.position = Vector2(0, 2)
	form.setup(58.0, Color("#5eead4"), 1.5, 0.88)
	p.add_child(form)

	var lbl := Label.new()
	lbl.text = label + "\n[E] Chuyển Khu"
	lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl.position = Vector2(-110, -222)
	lbl.size = Vector2(220, 40)
	lbl.add_theme_font_size_override("font_size", 13)
	lbl.add_theme_color_override("font_color", Color("#fde047"))
	lbl.add_theme_color_override("font_outline_color", Color("#140d0a"))
	lbl.add_theme_constant_override("outline_size", 4)
	p.add_child(lbl)

func _spawn_random_enemy(mdef: Dictionary, slot_i: int = -1) -> void:
	var list: Array = mdef["enemies"]
	var tpl: Dictionary = list[randi() % list.size()]
	var mw: float = float(mdef["width"])
	var spawn_x := randf_range(720.0, mw - 380.0)
	var spawn_y := GROUND_Y

	# Place half of mobs cleanly onto multi-tier floating platforms (just like NRO!)
	if not platforms.is_empty() and ((slot_i >= 0 and slot_i % 2 == 1) or (slot_i < 0 and randf() < 0.45)):
		var plat: Dictionary = platforms[randi() % platforms.size()]
		spawn_x = float(plat["x"]) + randf_range(40.0, float(plat["w"]) - 40.0)
		spawn_y = float(plat["y"])

	_create_enemy_entity(tpl, Vector2(spawn_x, spawn_y), false)

func _spawn_boss(mdef: Dictionary) -> void:
	var tpl: Dictionary = mdef["boss"]
	var pos := Vector2(float(mdef["width"]) - 460.0, 400.0)
	_create_enemy_entity(tpl, pos, true)

func _create_enemy_entity(tpl: Dictionary, pos: Vector2, is_boss: bool) -> void:
	var uid := _next_uid
	_next_uid += 1
	var vis: String = String(tpl["visual"])
	var root := Node2D.new()
	root.position = pos
	root.z_index = 16 if is_boss else 15
	actor_layer.add_child(root)

	if is_boss:
		var form := FormationNode.new()
		form.position = Vector2(0, -105)
		form.scale = Vector2(1.0, 1.0) # Vertical grand halo behind hovering Boss!
		form.setup(128.0, tpl.get("color", Color("#fde047")), -0.7, 0.55)
		root.add_child(form)
	else:
		var sh := Polygon2D.new()
		var pts := PackedVector2Array()
		for i in range(12):
			var a := (float(i) / 12.0) * TAU
			pts.append(Vector2(cos(a) * 32.0, sin(a) * 7.5))
		sh.polygon = pts
		sh.color = Color(0.05, 0.06, 0.08, 0.38)
		root.add_child(sh)

	var spr := Sprite2D.new()
	spr.texture = load(String(ENEMY_TEXTURES.get(vis, "res://assets/hd/mob_wolf.png")))
	var base_scale := 0.52 if is_boss else (0.38 if vis == "wolf" else 0.40)
	spr.scale = Vector2(base_scale, base_scale)
	spr.position = Vector2(0, -110 if is_boss else (-48 if vis == "wolf" else -64))
	root.add_child(spr)

	var top_off := 228.0 if is_boss else (106.0 if vis == "wolf" else 142.0)
	var bar_w := 124.0 if is_boss else 68.0
	var hp_bg := ColorRect.new()
	hp_bg.color = Color("#140d0a")
	hp_bg.position = Vector2(-bar_w * 0.5 - 1, -top_off - 1)
	hp_bg.size = Vector2(bar_w + 2, 8 if is_boss else 6)
	root.add_child(hp_bg)

	var hp_fill := ColorRect.new()
	hp_fill.color = Color("#f59e0b") if is_boss else Color("#ef4444")
	hp_fill.position = Vector2(-bar_w * 0.5, -top_off)
	hp_fill.size = Vector2(bar_w, 6 if is_boss else 4)
	root.add_child(hp_fill)

	var name_lbl := Label.new()
	name_lbl.text = String(tpl["name"])
	name_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	name_lbl.position = Vector2(-110, -top_off - 22)
	name_lbl.size = Vector2(220, 20)
	name_lbl.add_theme_font_size_override("font_size", 13 if is_boss else 11)
	name_lbl.add_theme_color_override("font_color", Color("#fde047") if is_boss else Color.WHITE)
	name_lbl.add_theme_color_override("font_outline_color", Color("#140d0a"))
	name_lbl.add_theme_constant_override("outline_size", 4)
	root.add_child(name_lbl)

	enemies.append({
		"uid": uid,
		"name": String(tpl["name"]),
		"visual": vis,
		"is_boss": is_boss,
		"root": root,
		"spr": spr,
		"base_scale": base_scale,
		"hp_fill": hp_fill,
		"bar_w": bar_w,
		"pos": pos,
		"home": pos,
		"vel": Vector2.ZERO,
		"facing": -1, # Generated mob sprites natively face LEFT!
		"hp": float(tpl["hp"]),
		"max_hp": float(tpl["hp"]),
		"atk": float(tpl["atk"]),
		"tu_vi": int(tpl["tu_vi"]),
		"stone": int(tpl["stone"]),
		"anim": randf() * 5.0,
		"atk_cd": 1.2,
		"hit_flash": 0.0,
		"freeze": 0.0,
		"knock_vx": 0.0,
	})

func _process(delta: float) -> void:
	elapsed_time += delta
	if shake_amount > 0.0:
		shake_amount = maxf(0.0, shake_amount - delta * 26.0)

	# Parallax background scroll linked smoothly to camera X!
	var mdef: Dictionary = GameData.MAPS[current_map_id]
	var mw: float = float(mdef["width"])
	if bg_sprite.texture != null:
		var rendered_w := bg_sprite.texture.get_size().x * bg_sprite.scale.x
		var max_scroll := maxf(0.0, rendered_w - 1280.0)
		var cam_frac := clampf((cam.position.x - 640.0) / maxf(1.0, mw - 1280.0), 0.0, 1.0)
		bg_sprite.position = Vector2(-cam_frac * max_scroll, -20.0)

	weather_particles.position = Vector2(cam.position.x, -20.0)

	if not logged_in:
		cam.position = Vector2(680.0 + sin(elapsed_time * 0.25) * 180.0, 380.0)
		return

	if paused:
		return

	_autosave_timer += delta
	if _autosave_timer >= 12.0:
		_autosave_timer = 0.0
		save_now()

	_update_player(delta)
	_update_enemies(delta)
	_update_projectiles(delta)
	_update_loot(delta)
	_update_floating_texts(delta)
	_update_respawns(delta)

	var shake_off := Vector2(randf_range(-shake_amount, shake_amount), randf_range(-shake_amount, shake_amount)) if shake_amount > 0.1 else Vector2.ZERO
	cam.position = Vector2(player_pos.x, clampf(player_pos.y - 120.0, 330.0, 395.0)) + shake_off
	state_changed.emit()

func _update_player(delta: float) -> void:
	var mdef: Dictionary = GameData.MAPS[current_map_id]
	var mw: float = float(mdef["width"])

	for i in range(6):
		if skill_cds[i] > 0.0:
			skill_cds[i] = maxf(0.0, skill_cds[i] - delta)
	if player_invuln_timer > 0.0:
		player_invuln_timer = maxf(0.0, player_invuln_timer - delta)
	if player_attack_anim > 0.0:
		player_attack_anim = maxf(0.0, player_attack_anim - delta)
	if drop_through_timer > 0.0:
		drop_through_timer = maxf(0.0, drop_through_timer - delta)
	if player_ascend_timer > 0.0:
		player_ascend_timer = maxf(0.0, player_ascend_timer - delta)
		if player_ascend_timer == 0.0:
			_refresh_hero_visuals()

	# Regen + Ki Charging Tu Vi
	var mp_regen := 22.0 if player_charging else 7.0
	var hp_regen := float(stats["max_hp"]) * (0.09 if player_charging else 0.015)
	player_mp = minf(float(stats["max_mp"]), player_mp + mp_regen * delta)
	player_hp = minf(float(stats["max_hp"]), player_hp + hp_regen * delta)
	if player_charging:
		account["tu_vi"] = int(account["tu_vi"]) + int(maxf(1.0, (2.5 + float(account["realm_index"])) * delta * 6.0))

	# 100% Keyboard Side-View NRO Controls (Lùi A/←, Tiến D/→, Nhảy W/↑, Xuống S/↓, Bay Space/Double-W!)
	var move_x := 0.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
		move_x -= 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
		move_x += 1.0
	var up_held := Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP)
	var down_held := Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN)
	var up_just := up_held and not jump_was_pressed
	var down_just := down_held and not down_was_pressed
	jump_was_pressed = up_held
	down_was_pressed = down_held

	if move_x != 0.0 or up_held or down_held:
		player_charging = false

	# Auto-Farm AI (moves horizontally, jumps/flies to target, casts combo!)
	if player_auto_farm and move_x == 0.0 and not up_held and not down_held and not enemies.is_empty():
		var tgt := _find_nearest_enemy()
		if not tgt.is_empty():
			target_enemy_uid = int(tgt["uid"])
			var dx: float = float(tgt["pos"].x) - player_pos.x
			var dy: float = float(tgt["pos"].y) - player_pos.y
			if absf(dx) > 105.0:
				move_x = 1.0 if dx > 0.0 else -1.0
			else:
				player_facing = 1 if dx >= 0.0 else -1
			if dy < -70.0 and not player_flying:
				player_flying = true
			if player_flying:
				player_vel.y = clampf(dy * 3.5, -FLY_SPEED * 0.75, FLY_SPEED * 0.75)
			if absf(dx) < 150.0 and absf(dy) < 120.0:
				for s in [5, 4, 3, 1, 0]:
					if cast_skill(s):
						break

	if move_x != 0.0:
		player_facing = 1 if move_x > 0.0 else -1

	var prev_y := player_pos.y

	if player_flying:
		# Free 2D NRO Flight atop glowing Spirit Sword!
		var spd := FLY_SPEED * (1.16 if player_ascend_timer > 0.0 else 1.0)
		player_vel.x = move_x * spd
		var fly_y := 0.0
		if up_held:
			fly_y -= 1.0
		if down_held:
			fly_y += 1.0
		if not player_auto_farm or fly_y != 0.0:
			player_vel.y = fly_y * (spd * 0.78)
		player_pos += player_vel * delta
		player_pos.y = clampf(player_pos.y, 115.0, GROUND_Y)
		on_ground = false
		if player_pos.y >= GROUND_Y - 1.0 and down_held:
			player_flying = false
			on_ground = true
			player_vel.y = 0.0
	else:
		# Snappy NRO Jump / Drop-Through / Gravity Physics!
		var spd := MOVE_SPEED * (1.18 if player_ascend_timer > 0.0 else 1.0)
		player_vel.x = move_x * spd

		if up_just:
			if on_ground:
				player_vel.y = JUMP_VELOCITY
				on_ground = false
				AnimeFx.spawn(vfx_layer, "dust", player_pos, Color.WHITE, 1.0, 20.0, 0.28)
			else:
				# Mid-air W press activates Ngự Kiếm Phi Hành (just like NRO double-jump into flight!)
				player_flying = true
				player_vel.y = -180.0
				AnimeFx.spawn(vfx_layer, "burst", player_pos + Vector2(0, -16), Color("#5eead4"), 1.0, 52.0, 0.28)

		if down_just and on_ground and player_pos.y < GROUND_Y - 5.0:
			# Drop down through floating platform!
			drop_through_timer = 0.24
			on_ground = false
			player_pos.y += 6.0
			player_vel.y = 140.0

		# Apply gravity (+ fast-fall if holding S in mid-air!)
		var grav := GRAVITY * (1.65 if (down_held and player_vel.y > 0.0) else 1.0)
		player_vel.y = minf(980.0, player_vel.y + grav * delta)
		player_pos += player_vel * delta

		# One-way platform landing check
		on_ground = false
		if player_vel.y >= 0.0 and drop_through_timer <= 0.0:
			for plat in platforms:
				var px := float(plat["x"])
				var py := float(plat["y"])
				var pw := float(plat["w"])
				if player_pos.x >= px - 14.0 and player_pos.x <= px + pw + 14.0:
					if prev_y <= py + 12.0 and player_pos.y >= py:
						player_pos.y = py
						player_vel.y = 0.0
						on_ground = true
						break

		# Ground floor landing
		if player_pos.y >= GROUND_Y:
			if prev_y < GROUND_Y - 12.0:
				AnimeFx.spawn(vfx_layer, "dust", Vector2(player_pos.x, GROUND_Y), Color.WHITE, 1.0, 22.0, 0.25)
			player_pos.y = GROUND_Y
			player_vel.y = 0.0
			on_ground = true

	player_pos.x = clampf(player_pos.x, 48.0, mw - 48.0)

	# Running dust puffs on ground
	if on_ground and absf(player_vel.x) > 80.0:
		_dust_timer += delta
		if _dust_timer >= 0.22:
			_dust_timer = 0.0
			AnimeFx.spawn(vfx_layer, "dust", player_pos + Vector2(-player_facing * 18.0, 0), Color.WHITE, 1.0, 14.0, 0.24)

	# Dynamic 60 FPS Anime Procedural Animation (Alive like NRO!)
	hero_root.position = player_pos
	var bob := 0.0
	var tilt := 0.0
	var sx := 1.0
	var sy := 1.0

	if player_flying:
		bob = -14.0 + sin(elapsed_time * 6.5) * 6.0
		tilt = (move_x * 0.14)
	elif not on_ground:
		tilt = (player_vel.x / MOVE_SPEED) * 0.10
		sy = 1.06 if player_vel.y < 0.0 else 0.96
		sx = 1.0 / sy
	elif absf(player_vel.x) > 20.0:
		bob = -absf(sin(elapsed_time * 15.0)) * 9.0
		tilt = player_facing * 0.09
		sy = 1.0 + sin(elapsed_time * 30.0) * 0.03
	else:
		# Smooth martial-arts breathing idle
		sy = 1.0 + sin(elapsed_time * 3.4) * 0.025
		sx = 1.0 - sin(elapsed_time * 3.4) * 0.015

	var lunge_x := 0.0
	if player_attack_anim > 0.0:
		var prog := sin((player_attack_anim / 0.24) * PI)
		lunge_x = player_facing * prog * 24.0
		tilt = player_facing * prog * 0.16

	hero_visual.position = Vector2(lunge_x, bob)
	hero_visual.rotation = tilt
	hero_visual.scale = Vector2(float(player_facing) * sx, sy)
	hero_sprite.modulate = Color(1, 1, 1, 0.6) if (player_invuln_timer > 0.0 and int(elapsed_time * 22.0) % 2 == 0) else Color.WHITE

	# Shadow sits on surface below or fades with height
	var h_above := maxf(0.0, GROUND_Y - player_pos.y)
	hero_shadow.visible = on_ground or h_above < 40.0
	hero_shadow.modulate.a = clampf(1.0 - h_above / 160.0, 0.12, 0.45)

	# Flying Spirit Sword + Ki Charging / Ascension Aura
	hero_fly_sword.visible = player_flying
	hero_fly_sword.position = Vector2(0, 6)
	hero_aura.visible = player_charging or player_ascend_timer > 0.0
	if hero_aura.visible:
		var pulse := 0.92 + sin(elapsed_time * 18.0) * 0.14
		hero_aura.scale = Vector2(pulse, pulse)
		var aura_col: Color = Color("#fde047") if player_ascend_timer > 0.0 else GameData.get_path_def(String(account["path"]))["color"]
		hero_aura.modulate = aura_col

	hero_formation.visible = player_charging or player_ascend_timer > 0.0

	# Orbiting Spirit Swords scaling across 16 realms!
	for i in range(orbit_swords.size()):
		var ang := elapsed_time * (4.2 if player_ascend_timer > 0.0 else 2.2) + (float(i) / float(orbit_swords.size())) * TAU
		orbit_swords[i].position = Vector2(cos(ang) * 64.0, -78.0 + bob + sin(ang) * 28.0)
		orbit_swords[i].rotation = ang + PI * 0.5

func _find_nearest_enemy() -> Dictionary:
	var best: Dictionary = {}
	var best_d := 999999.0
	for e in enemies:
		var d := player_pos.distance_to(e["pos"])
		if d < best_d:
			best_d = d
			best = e
	return best

func _get_target_or_nearest() -> Dictionary:
	for e in enemies:
		if int(e["uid"]) == target_enemy_uid:
			return e
	return _find_nearest_enemy()

func cycle_target() -> void:
	if enemies.is_empty():
		target_enemy_uid = -1
		return
	var idx := -1
	for i in range(enemies.size()):
		if int(enemies[i]["uid"]) == target_enemy_uid:
			idx = i
			break
	target_enemy_uid = int(enemies[(idx + 1) % enemies.size()]["uid"])

func toggle_fly() -> void:
	player_flying = not player_flying
	player_charging = false
	if player_flying:
		player_vel.y = -120.0
		AnimeFx.spawn(vfx_layer, "burst", player_pos + Vector2(0, -16), Color("#5eead4"), 1.0, 58.0, 0.3)
		toast_emitted.emit("Ngự Kiếm Phi Hành: BẬT! (W bay lên · S bay xuống)", "info")
	else:
		toast_emitted.emit("Hạ Kiếm!", "info")

func toggle_auto_farm() -> void:
	player_auto_farm = not player_auto_farm
	toast_emitted.emit("Tự Động Tu Luyện: BẬT" if player_auto_farm else "Tự Động Tu Luyện: TẮT", "info")

func use_elixir() -> void:
	var cnt := int(account.get("elixirs", 0))
	if cnt <= 0:
		toast_emitted.emit("Hết Hồi Nguyên Linh Đan! Hãy mua thêm ở Tiên Các [B].", "danger")
		return
	account["elixirs"] = cnt - 1
	player_hp = minf(float(stats["max_hp"]), player_hp + float(stats["max_hp"]) * 0.55)
	player_mp = minf(float(stats["max_mp"]), player_mp + float(stats["max_mp"]) * 0.55)
	AnimeFx.spawn(vfx_layer, "burst", player_pos + Vector2(0, -64), Color("#86efac"), 1.0, 75.0, 0.38)
	_spawn_floating_text(player_pos + Vector2(0, -120), "+Linh Đan!", Color("#86efac"))
	state_changed.emit()

func interact_nearby() -> void:
	var mdef: Dictionary = GameData.MAPS[current_map_id]
	if mdef.has("npc"):
		var nx := float(mdef["npc"]["x"])
		if absf(player_pos.x - nx) < 140.0:
			interact_elder_requested.emit()
			return
	for pt in mdef["portals"]:
		if absf(player_pos.x - float(pt["x"])) < 110.0:
			teleport_to_map(String(pt["target"]))
			return

func teleport_to_map(target_id: String) -> void:
	var mdef: Dictionary = GameData.MAPS.get(target_id, {})
	if mdef.is_empty():
		return
	var req := int(mdef["min_realm"])
	if int(account["realm_index"]) < req:
		var rname := String(GameData.get_realm(req)["name"])
		toast_emitted.emit("Cảnh giới chưa đủ! Cần đạt %s để vào %s." % [rname, String(mdef["name"])], "danger")
		return
	load_map(target_id, true)
	toast_emitted.emit("Truyền tống đến %s!" % String(mdef["name"]), "gold")

func cast_skill(slot: int) -> bool:
	if not logged_in or paused or slot < 0 or slot >= 6:
		return false
	var pdef: Dictionary = GameData.get_path_def(String(account["path"]))
	var sdef: Dictionary = pdef["skills"][slot]
	if int(account["realm_index"]) < int(sdef["unlock"]):
		toast_emitted.emit("Chiêu %s mở khóa ở %s!" % [String(sdef["name"]), String(GameData.get_realm(int(sdef["unlock"]))["name"])], "danger")
		return false
	if skill_cds[slot] > 0.0:
		return false
	var mp_cost := float(sdef["mp"])
	if player_mp < mp_cost:
		return false

	var kind := String(sdef["kind"])
	var col: Color = sdef["color"]

	if kind == "charge_ki":
		player_charging = not player_charging
		skill_cds[slot] = 0.6
		hero_formation.ring_color = col
		if player_charging:
			AnimeFx.spawn(vfx_layer, "burst", player_pos + Vector2(0, -64), col, 1.0, 95.0, 0.35)
			toast_emitted.emit("Gồng %s — Hồi Linh Lực & tăng Tu Vi!" % String(sdef["name"]), "info")
		return true

	player_charging = false
	player_mp -= mp_cost
	skill_cds[slot] = float(sdef["cd"])
	player_attack_anim = 0.24

	var atk_mult := float(sdef["mult"]) * (1.45 if player_ascend_timer > 0.0 else 1.0)
	var base_dmg := float(stats["atk"]) * atk_mult
	var tgt := _get_target_or_nearest()
	var face := float(player_facing)
	if not tgt.is_empty() and player_pos.distance_to(tgt["pos"]) < 420.0:
		face = 1.0 if float(tgt["pos"].x) >= player_pos.x else -1.0
		player_facing = int(face)

	match kind:
		"slash", "slash_red", "slash_ice":
			AnimeFx.spawn(vfx_layer, "slash", player_pos + Vector2(face * 48.0, -68.0), col, face, 92.0, 0.24)
			_damage_in_radius(player_pos + Vector2(face * 74.0, -54.0), 125.0, base_dmg, false, col, face * 160.0)
		"wave_cyan", "wave_crimson", "wave_gold":
			# NRO-style piercing Anime Crescent Energy Wave!
			AnimeFx.spawn(vfx_layer, "burst", player_pos + Vector2(face * 40.0, -68.0), col, face, 52.0, 0.24)
			_spawn_wave_projectile(player_pos + Vector2(face * 54.0, -68.0), Vector2(face, 0.0), base_dmg, col, true)
		"sword_rain":
			var cx: float = float(tgt["pos"].x) if (not tgt.is_empty() and absf(float(tgt["pos"].x) - player_pos.x) < 520.0) else (player_pos.x + face * 190.0)
			var cy: float = float(tgt["pos"].y) if (not tgt.is_empty() and absf(float(tgt["pos"].x) - player_pos.x) < 520.0) else player_pos.y
			for i in range(5):
				var ox := (float(i) - 2.0) * 56.0
				AnimeFx.spawn(vfx_layer, "falling_sword", Vector2(cx + ox, cy), col, 1.0, 90.0, 0.55)
			_damage_in_radius(Vector2(cx, cy - 50.0), 195.0, base_dmg, false, col, 0.0)
			shake_amount = 7.0
		"ice_nova":
			AnimeFx.spawn(vfx_layer, "burst", player_pos + Vector2(0, -64), col, 1.0, 190.0, 0.48)
			_damage_in_radius(player_pos + Vector2(0, -54.0), 220.0, base_dmg, true, col, 0.0)
			shake_amount = 6.0
		"lightning":
			var cx: float = float(tgt["pos"].x) if (not tgt.is_empty() and absf(float(tgt["pos"].x) - player_pos.x) < 520.0) else (player_pos.x + face * 190.0)
			var cy: float = float(tgt["pos"].y) if (not tgt.is_empty() and absf(float(tgt["pos"].x) - player_pos.x) < 520.0) else player_pos.y
			for i in range(3):
				AnimeFx.spawn(vfx_layer, "lightning", Vector2(cx + (float(i) - 1.0) * 72.0, cy), col, 1.0, 90.0, 0.42)
			_damage_in_radius(Vector2(cx, cy - 50.0), 200.0, base_dmg, false, col, 0.0)
			shake_amount = 9.0
		"blink_crit":
			# NRO Instant Transmission behind target + devastating slash!
			AnimeFx.spawn(vfx_layer, "burst", player_pos + Vector2(0, -68), col, 1.0, 68.0, 0.28)
			if not tgt.is_empty() and player_pos.distance_to(tgt["pos"]) < 680.0:
				player_pos = Vector2(float(tgt["pos"].x) - face * 72.0, float(tgt["pos"].y))
				player_vel.y = 0.0
			else:
				player_pos.x += face * 210.0
			AnimeFx.spawn(vfx_layer, "slash", player_pos + Vector2(face * 48.0, -68.0), col, face, 128.0, 0.30)
			_damage_in_radius(player_pos + Vector2(face * 68.0, -54.0), 155.0, base_dmg * 1.25, false, col, face * 240.0)
			shake_amount = 8.0
		"flame_pillars":
			var cx: float = float(tgt["pos"].x) if (not tgt.is_empty() and absf(float(tgt["pos"].x) - player_pos.x) < 520.0) else (player_pos.x + face * 190.0)
			var cy: float = float(tgt["pos"].y) if (not tgt.is_empty() and absf(float(tgt["pos"].x) - player_pos.x) < 520.0) else player_pos.y
			for i in range(4):
				AnimeFx.spawn(vfx_layer, "flame_pillar", Vector2(cx + (float(i) - 1.5) * 62.0, cy), col, 1.0, 90.0, 0.48)
			_damage_in_radius(Vector2(cx, cy - 60.0), 205.0, base_dmg, false, col, 0.0)
			shake_amount = 7.0
		"tornado":
			AnimeFx.spawn(vfx_layer, "tornado", player_pos, col, face, 160.0, 0.65)
			_damage_in_radius(player_pos + Vector2(0, -70.0), 215.0, base_dmg, false, col, 0.0)
			shake_amount = 6.0
		"ascend":
			player_ascend_timer = 10.0
			_refresh_hero_visuals()
			AnimeFx.spawn(vfx_layer, "burst", player_pos + Vector2(0, -70), col, 1.0, 230.0, 0.55)
			_damage_in_radius(player_pos + Vector2(0, -60.0), 255.0, base_dmg, false, col, 0.0)
			toast_emitted.emit("%s kích hoạt — Công +45%%, +3 Phi Kiếm (10s)!" % String(sdef["name"]), "realm")
			shake_amount = 10.0

	return true

func _spawn_wave_projectile(pos: Vector2, dir: Vector2, dmg: float, col: Color, is_player: bool) -> void:
	var n := Node2D.new()
	n.position = pos
	n.z_index = 32
	vfx_layer.add_child(n)

	var outer := Polygon2D.new()
	if is_player:
		outer.polygon = PackedVector2Array([Vector2(-46, -18), Vector2(18, -32), Vector2(44, 0), Vector2(18, 32), Vector2(-46, 18), Vector2(-12, 0)])
	else:
		var pts := PackedVector2Array()
		for i in range(12):
			var a := (float(i) / 12.0) * TAU
			pts.append(Vector2(cos(a) * 20.0, sin(a) * 20.0))
		outer.polygon = pts
	outer.color = Color(col.r, col.g, col.b, 0.85)
	n.add_child(outer)

	var inner := Polygon2D.new()
	inner.polygon = outer.polygon
	inner.scale = Vector2(0.58, 0.58)
	inner.color = Color(1.0, 1.0, 1.0, 0.95)
	n.add_child(inner)
	n.rotation = dir.angle()

	projectiles.append({
		"node": n, "pos": pos, "vel": dir * (740.0 if is_player else 420.0),
		"dmg": dmg, "col": col, "is_player": is_player, "life": 1.15, "hit_uids": [],
	})

func _damage_in_radius(center: Vector2, radius: float, raw_dmg: float, freeze_hit: bool, col: Color, knock_x: float) -> void:
	for i in range(enemies.size() - 1, -1, -1):
		var e := enemies[i]
		var e_center := Vector2(e["pos"]) + Vector2(0, -90.0 if bool(e["is_boss"]) else -54.0)
		if center.distance_to(e_center) <= radius:
			_hit_enemy(e, raw_dmg, freeze_hit, col, knock_x)

func _hit_enemy(e: Dictionary, raw_dmg: float, freeze_hit: bool, col: Color, knock_x: float) -> void:
	var is_crit := randf() < 0.24
	var dmg := raw_dmg * (1.65 if is_crit else randf_range(0.92, 1.08))
	e["hp"] = float(e["hp"]) - dmg
	e["hit_flash"] = 0.14
	if not bool(e["is_boss"]):
		e["knock_vx"] = knock_x
	if freeze_hit:
		e["freeze"] = 2.6
	var label := ("%d!" % int(dmg)) if is_crit else ("%d" % int(dmg))
	_spawn_floating_text(Vector2(e["pos"]) + Vector2(randf_range(-18, 18), -110), label, Color("#fde047") if is_crit else col)

	if String(account["path"]) == "ma":
		player_hp = minf(float(stats["max_hp"]), player_hp + dmg * 0.06)

	if float(e["hp"]) <= 0.0:
		_kill_enemy(e)

func _kill_enemy(e: Dictionary) -> void:
	AnimeFx.spawn(vfx_layer, "burst", Vector2(e["pos"]) + Vector2(0, -64), Color("#fde047") if bool(e["is_boss"]) else Color("#fb923c"), 1.0, 120.0 if bool(e["is_boss"]) else 72.0, 0.42)
	account["tu_vi"] = int(account["tu_vi"]) + int(e["tu_vi"])
	account["spirit_stones"] = int(account["spirit_stones"]) + int(e["stone"])
	if bool(e["is_boss"]):
		account["boss_kills"] = int(account.get("boss_kills", 0)) + 1
		account["elixirs"] = int(account.get("elixirs", 0)) + 2
		_boss_respawn_timer = 18.0
		toast_emitted.emit("Hạ gục %s! +%d Tu Vi, +%d Linh Thạch, +2 Linh Đan!" % [String(e["name"]), int(e["tu_vi"]), int(e["stone"])], "gold")
	else:
		account["kills"] = int(account.get("kills", 0)) + 1
		_spawn_loot(Vector2(e["pos"]) + Vector2(0, -18), int(e["stone"]))

	e["root"].queue_free()
	enemies.erase(e)
	if int(e["uid"]) == target_enemy_uid:
		target_enemy_uid = -1

func _spawn_loot(pos: Vector2, stone_val: int) -> void:
	var n := Polygon2D.new()
	n.polygon = PackedVector2Array([Vector2(0, -9), Vector2(7, 0), Vector2(0, 9), Vector2(-7, 0)])
	n.color = Color("#5eead4")
	n.position = pos
	vfx_layer.add_child(n)
	loot_drops.append({"node": n, "pos": pos, "stone": maxi(2, int(stone_val * 0.25)), "life": 12.0})

func _update_enemies(delta: float) -> void:
	var mdef: Dictionary = GameData.MAPS[current_map_id]
	var in_safe := player_pos.x < float(mdef["safe_x_max"])

	for e in enemies:
		e["anim"] = float(e["anim"]) + delta
		if float(e["hit_flash"]) > 0.0:
			e["hit_flash"] = maxf(0.0, float(e["hit_flash"]) - delta)
		if float(e["freeze"]) > 0.0:
			e["freeze"] = maxf(0.0, float(e["freeze"]) - delta)

		var spr: Sprite2D = e["spr"]
		if float(e["hit_flash"]) > 0.0:
			spr.modulate = Color(2.4, 2.4, 2.4)
		elif float(e["freeze"]) > 0.0:
			spr.modulate = Color(0.55, 0.85, 1.45)
		else:
			spr.modulate = Color.WHITE

		var pos: Vector2 = e["pos"]
		var is_boss := bool(e["is_boss"])

		# Apply knockback decay
		var kvx := float(e["knock_vx"])
		if absf(kvx) > 4.0:
			pos.x += kvx * delta
			e["knock_vx"] = kvx * pow(0.05, delta)

		if float(e["freeze"]) <= 0.0:
			if is_boss:
				# Boss hovers majestically in mid-air & fires glowing energy orbs!
				var home: Vector2 = e["home"]
				var target_x := home.x + sin(float(e["anim"]) * 0.8) * 140.0
				var target_y := 375.0 + sin(float(e["anim"]) * 1.9) * 58.0
				pos = pos.lerp(Vector2(target_x, target_y), clampf(delta * 2.5, 0.0, 1.0))
				var face_dir := -1 if player_pos.x < pos.x else 1
				e["facing"] = face_dir
				if not in_safe and pos.distance_to(player_pos) < 620.0:
					e["atk_cd"] = float(e["atk_cd"]) - delta
					if float(e["atk_cd"]) <= 0.0:
						e["atk_cd"] = 2.1
						var aim := (player_pos + Vector2(0, -64) - (pos + Vector2(0, -90))).normalized()
						_spawn_wave_projectile(pos + Vector2(0, -90), aim, float(e["atk"]), Color("#fb923c"), false)
			else:
				var dist := pos.distance_to(player_pos)
				if not in_safe and dist < 380.0 and absf(player_pos.y - pos.y) < 110.0:
					var dx := player_pos.x - pos.x
					e["facing"] = 1 if dx > 0.0 else -1
					if absf(dx) > 68.0:
						pos.x += float(e["facing"]) * 125.0 * delta
					else:
						e["atk_cd"] = float(e["atk_cd"]) - delta
						if float(e["atk_cd"]) <= 0.0:
							e["atk_cd"] = 1.15
							_damage_player(float(e["atk"]))
				else:
					# Patrol calmly around home x
					var hx := float(e["home"].x)
					pos.x += float(e["facing"]) * 55.0 * delta
					if absf(pos.x - hx) > 105.0:
						e["facing"] = -int(e["facing"])

		pos.x = clampf(pos.x, float(mdef["safe_x_max"]) + 40.0, float(mdef["width"]) - 120.0)
		e["pos"] = pos
		e["root"].position = pos

		# Flip & lively anime breathing/bounce (mobs natively face LEFT!)
		var bs: float = float(e["base_scale"])
		var flip_sign := -float(e["facing"])
		var bob_y := sin(float(e["anim"]) * (4.0 if is_boss else 7.5)) * (8.0 if is_boss else 4.0)
		spr.scale = Vector2(flip_sign * bs, bs * (1.0 + sin(float(e["anim"]) * 4.5) * 0.025))
		spr.position.y = (-110.0 if is_boss else (-48.0 if String(e["visual"]) == "wolf" else -64.0)) + bob_y

		var ratio := clampf(float(e["hp"]) / maxf(1.0, float(e["max_hp"])), 0.0, 1.0)
		e["hp_fill"].size.x = float(e["bar_w"]) * ratio

func _damage_player(raw_atk: float) -> void:
	if player_invuln_timer > 0.0:
		return
	var taken := maxf(2.0, raw_atk - float(stats["def"]) * 0.6)
	player_hp -= taken
	player_invuln_timer = 0.5
	_spawn_floating_text(player_pos + Vector2(0, -130), "-%d" % int(taken), Color("#f87171"))
	if player_hp <= 0.0:
		player_hp = float(stats["max_hp"])
		player_mp = float(stats["max_mp"])
		load_map("thanhvan", true)
		toast_emitted.emit("Trọng thương! Đã hộ tống về Thanh Vân Tông hồi phục.", "danger")

func _update_projectiles(delta: float) -> void:
	for i in range(projectiles.size() - 1, -1, -1):
		var pr := projectiles[i]
		pr["life"] = float(pr["life"]) - delta
		pr["pos"] = Vector2(pr["pos"]) + Vector2(pr["vel"]) * delta
		pr["node"].position = pr["pos"]

		var remove_now := float(pr["life"]) <= 0.0
		if bool(pr["is_player"]):
			for j in range(enemies.size() - 1, -1, -1):
				var e := enemies[j]
				var uid := int(e["uid"])
				if pr["hit_uids"].has(uid):
					continue
				var ec := Vector2(e["pos"]) + Vector2(0, -90.0 if bool(e["is_boss"]) else -54.0)
				if Vector2(pr["pos"]).distance_to(ec) < (82.0 if bool(e["is_boss"]) else 58.0):
					pr["hit_uids"].append(uid)
					_hit_enemy(e, float(pr["dmg"]), false, pr["col"], signf(float(pr["vel"].x)) * 180.0)
					AnimeFx.spawn(vfx_layer, "burst", pr["pos"], pr["col"], 1.0, 46.0, 0.24)
		else:
			if Vector2(pr["pos"]).distance_to(player_pos + Vector2(0, -68.0)) < 48.0:
				_damage_player(float(pr["dmg"]))
				AnimeFx.spawn(vfx_layer, "burst", pr["pos"], pr["col"], 1.0, 48.0, 0.25)
				remove_now = true

		if remove_now:
			pr["node"].queue_free()
			projectiles.remove_at(i)

func _update_loot(delta: float) -> void:
	for i in range(loot_drops.size() - 1, -1, -1):
		var l := loot_drops[i]
		l["life"] = float(l["life"]) - delta
		var pos: Vector2 = l["pos"]
		if pos.distance_to(player_pos + Vector2(0, -40.0)) < 150.0:
			pos = pos.lerp(player_pos + Vector2(0, -40.0), clampf(delta * 9.0, 0.0, 1.0))
			l["pos"] = pos
		l["node"].position = pos + Vector2(0, sin(elapsed_time * 5.0) * 4.0)
		if pos.distance_to(player_pos + Vector2(0, -40.0)) < 36.0:
			account["spirit_stones"] = int(account["spirit_stones"]) + int(l["stone"])
			l["node"].queue_free()
			loot_drops.remove_at(i)
		elif float(l["life"]) <= 0.0:
			l["node"].queue_free()
			loot_drops.remove_at(i)

func _spawn_floating_text(pos: Vector2, txt: String, col: Color) -> void:
	var lbl := Label.new()
	lbl.text = txt
	lbl.position = pos
	lbl.add_theme_font_size_override("font_size", 18)
	lbl.add_theme_color_override("font_color", col)
	lbl.add_theme_color_override("font_outline_color", Color("#140d0a"))
	lbl.add_theme_constant_override("outline_size", 5)
	vfx_layer.add_child(lbl)
	floating_texts.append({"node": lbl, "life": 0.85, "max": 0.85})

func _update_floating_texts(delta: float) -> void:
	for i in range(floating_texts.size() - 1, -1, -1):
		var ft := floating_texts[i]
		ft["life"] = float(ft["life"]) - delta
		var lbl: Label = ft["node"]
		lbl.position.y -= 44.0 * delta
		lbl.modulate.a = clampf(float(ft["life"]) / float(ft["max"]), 0.0, 1.0)
		if float(ft["life"]) <= 0.0:
			lbl.queue_free()
			floating_texts.remove_at(i)

func _update_respawns(delta: float) -> void:
	var mdef: Dictionary = GameData.MAPS[current_map_id]
	var normal_count := 0
	var has_boss := false
	for e in enemies:
		if bool(e["is_boss"]):
			has_boss = true
		else:
			normal_count += 1
	if normal_count < 8:
		_respawn_timer += delta
		if _respawn_timer >= 2.2:
			_respawn_timer = 0.0
			_spawn_random_enemy(mdef)
	if not has_boss:
		_boss_respawn_timer -= delta
		if _boss_respawn_timer <= 0.0:
			_spawn_boss(mdef)
			toast_emitted.emit("Boss %s đã tái xuất!" % String(mdef["boss"]["name"]), "danger")

func can_breakthrough() -> bool:
	if account.is_empty():
		return false
	var idx := int(account["realm_index"])
	if idx >= GameData.REALMS.size() - 1:
		return false
	return int(account["tu_vi"]) >= int(GameData.get_realm(idx)["req"])

func attempt_breakthrough() -> bool:
	if not can_breakthrough():
		toast_emitted.emit("Tu Vi chưa đủ để đột phá cảnh giới!", "danger")
		return false
	var idx := int(account["realm_index"])
	var req := int(GameData.get_realm(idx)["req"])
	account["tu_vi"] = int(account["tu_vi"]) - req
	account["realm_index"] = idx + 1
	stats = GameData.compute_stats(account)
	player_hp = float(stats["max_hp"])
	player_mp = float(stats["max_mp"])
	_refresh_hero_visuals()
	AnimeFx.spawn(vfx_layer, "lightning", player_pos, Color("#fde047"), 1.0, 120.0, 0.55)
	AnimeFx.spawn(vfx_layer, "burst", player_pos + Vector2(0, -64), Color("#fde047"), 1.0, 220.0, 0.65)
	save_now()
	toast_emitted.emit("ĐỘT PHÁ THÀNH CÔNG! Tấn thăng %s!" % String(GameData.get_realm(idx + 1)["name"]), "realm")
	state_changed.emit()
	return true

func buy_or_equip_item(item_id: String) -> void:
	var it := GameData.get_item(item_id)
	if it.is_empty():
		return
	var slot := String(it["slot"])
	var owned: Array = account.get("owned_items", [])
	if slot == "elixir":
		var cost := int(it["cost"])
		if int(account["spirit_stones"]) < cost:
			toast_emitted.emit("Không đủ Linh Thạch!", "danger")
			return
		account["spirit_stones"] = int(account["spirit_stones"]) - cost
		account["elixirs"] = int(account.get("elixirs", 0)) + 3
		save_now()
		toast_emitted.emit("Đã mua +3 Hồi Nguyên Linh Đan!", "gold")
		state_changed.emit()
		return

	if not owned.has(item_id):
		var cost := int(it["cost"])
		if int(account["spirit_stones"]) < cost:
			toast_emitted.emit("Không đủ Linh Thạch để thỉnh %s!" % String(it["name"]), "danger")
			return
		account["spirit_stones"] = int(account["spirit_stones"]) - cost
		owned.append(item_id)
		account["owned_items"] = owned
		toast_emitted.emit("Đã mua & trang bị %s!" % String(it["name"]), "gold")
	else:
		toast_emitted.emit("Đã trang bị %s!" % String(it["name"]), "info")

	account["equipment"][slot] = item_id
	stats = GameData.compute_stats(account)
	player_hp = minf(player_hp, float(stats["max_hp"]))
	player_mp = minf(player_mp, float(stats["max_mp"]))
	_refresh_hero_visuals()
	save_now()
	state_changed.emit()
