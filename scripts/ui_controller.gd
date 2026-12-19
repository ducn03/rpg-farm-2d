class_name UIController
extends CanvasLayer

@export var world_path: NodePath
var world: WorldController

# Root layers
var title_root: Control
var hud_root: Control
var modal_backdrop: ColorRect
var modal_panel: PanelContainer
var modal_title_lbl: Label
var modal_body: VBoxContainer
var toast_label: Label
var toast_timer: float = 0.0

# HUD refs
var hud_name_lbl: Label
var hud_realm_lbl: Label
var hud_hp_bar: ProgressBar
var hud_mp_bar: ProgressBar
var hud_tuvi_bar: ProgressBar
var hud_hp_txt: Label
var hud_mp_txt: Label
var hud_tuvi_txt: Label
var hud_stone_lbl: Label
var hud_map_lbl: Label
var hud_mode_lbl: Label
var hud_elixir_btn: Button
var hud_auto_btn: Button
var hud_break_btn: Button
var boss_box: PanelContainer
var boss_name_lbl: Label
var boss_hp_bar: ProgressBar
var skill_btns: Array[Button] = []

var active_modal: String = "" # "", "account", "inventory", "help"
var active_acc_tab: String = "saves"
var active_inv_tab: String = "equip"
var create_path_id: String = "tien"
var modal_error_msg: String = ""

func _ready() -> void:
	world = get_node(world_path) as WorldController
	world.state_changed.connect(_sync_hud)
	world.toast_emitted.connect(_show_toast)
	world.interact_elder_requested.connect(func(): _open_inventory("equip"))

	_build_title_screen()
	_build_hud()
	_build_modal_shell()
	_build_toast()
	_show_title_screen()
	if OS.get_cmdline_user_args().has("--capture-demo"):
		_run_demo_capture()

func _run_demo_capture() -> void:
	var out_dir := "C:/Users/Dinh Duc/.gemini/antigravity/brain/6accc190-48ec-44ce-9dcd-8debfd19f27a/scratch"
	await get_tree().process_frame
	await get_tree().process_frame
	await get_tree().process_frame
	get_viewport().get_texture().get_image().save_png(out_dir + "/nro_title.png")

	# Log into admin (Quy Khư Tiên Đế) in Thanh Vân Tông and cast Sword Wave + Ki Aura!
	var res := SaveManager.verify_login("admin", "admin")
	if bool(res["ok"]):
		_enter_game(res["account"])
	await get_tree().process_frame
	await get_tree().process_frame
	world.player_pos = Vector2(560.0, world.GROUND_Y)
	world.cast_skill(1)
	await get_tree().process_frame
	await get_tree().process_frame
	get_viewport().get_texture().get_image().save_png(out_dir + "/nro_thanhvan.png")

	# Teleport to Hàn Phách Quốc snow biome, fly mid-air near Boss Dragon & cast Sword Rain!
	world.teleport_to_map("hanphach")
	await get_tree().process_frame
	world.player_flying = true
	world.player_pos = Vector2(1850.0, 420.0)
	world.cast_skill(3)
	await get_tree().process_frame
	await get_tree().process_frame
	get_viewport().get_texture().get_image().save_png(out_dir + "/nro_hanphach.png")
	get_tree().quit()

func _make_panel_style(bg: Color, border: Color, bw: int = 2, radius: int = 6) -> StyleBoxFlat:
	var st := StyleBoxFlat.new()
	st.bg_color = bg
	st.border_color = border
	st.set_border_width_all(bw)
	st.set_corner_radius_all(radius)
	st.content_margin_left = 12
	st.content_margin_right = 12
	st.content_margin_top = 10
	st.content_margin_bottom = 10
	return st

func _style_button(btn: Button, primary: bool = false, danger: bool = false) -> void:
	var bg := Color("#7a5527") if primary else (Color("#692222") if danger else Color("#332419"))
	var hover := Color("#9c6e34") if primary else (Color("#8a2b2b") if danger else Color("#4a3424"))
	var border := Color("#e5c278") if primary else (Color("#e06c6c") if danger else Color("#a68246"))
	btn.add_theme_stylebox_override("normal", _make_panel_style(bg, border, 2, 4))
	btn.add_theme_stylebox_override("hover", _make_panel_style(hover, Color("#fde047"), 2, 4))
	btn.add_theme_stylebox_override("pressed", _make_panel_style(bg.darkened(0.2), border, 2, 4))
	btn.add_theme_color_override("font_color", Color("#fdf3dc"))
	btn.add_theme_color_override("font_hover_color", Color("#fffbeb"))
	btn.focus_mode = Control.FOCUS_NONE

func _style_wood_button(btn: Button) -> void:
	btn.custom_minimum_size = Vector2(310, 50)
	btn.add_theme_font_size_override("font_size", 18)
	btn.add_theme_stylebox_override("normal", _make_panel_style(Color("#9e6b3b"), Color("#2c190d"), 3, 4))
	btn.add_theme_stylebox_override("hover", _make_panel_style(Color("#bc844c"), Color("#fde047"), 3, 4))
	btn.add_theme_stylebox_override("pressed", _make_panel_style(Color("#7a4f28"), Color("#2c190d"), 3, 4))
	btn.add_theme_color_override("font_color", Color("#fff6e0"))
	btn.add_theme_color_override("font_outline_color", Color("#26150a"))
	btn.add_theme_constant_override("outline_size", 4)
	btn.focus_mode = Control.FOCUS_NONE

func _build_title_screen() -> void:
	title_root = Control.new()
	title_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(title_root)

	var dim := ColorRect.new()
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	dim.color = Color(0.06, 0.09, 0.11, 0.25)
	title_root.add_child(dim)

	# Showcase HD Anime Xianxia Cultivators flanking the Title Screen cleanly on the grass!
	var left_hero := TextureRect.new()
	left_hero.texture = load("res://assets/px/hero_tien.png")
	left_hero.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	left_hero.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	left_hero.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	left_hero.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	left_hero.position = Vector2(58, -458)
	left_hero.size = Vector2(345, 365)
	title_root.add_child(left_hero)

	var right_hero := TextureRect.new()
	right_hero.texture = load("res://assets/px/hero_yeu.png")
	right_hero.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	right_hero.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	right_hero.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	right_hero.flip_h = true
	right_hero.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	right_hero.position = Vector2(-403, -458)
	right_hero.size = Vector2(345, 365)
	title_root.add_child(right_hero)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	title_root.add_child(center)

	var vbox := VBoxContainer.new()
	vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	vbox.add_theme_constant_override("separation", 14)
	center.add_child(vbox)

	var title := Label.new()
	title.text = "TU TIÊN KÝ"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 58)
	title.add_theme_color_override("font_color", Color("#f8e09e"))
	title.add_theme_color_override("font_outline_color", Color("#24140a"))
	title.add_theme_constant_override("outline_size", 10)
	vbox.add_child(title)

	var sub := Label.new()
	sub.text = "NGỰ KIẾM HUYỀN HOANG · GODOT 4 GPU EDITION"
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub.add_theme_font_size_override("font_size", 15)
	sub.add_theme_color_override("font_color", Color("#e2f1ea"))
	sub.add_theme_color_override("font_outline_color", Color("#16100c"))
	sub.add_theme_constant_override("outline_size", 4)
	vbox.add_child(sub)

	var spacer := Control.new()
	spacer.custom_minimum_size = Vector2(0, 10)
	vbox.add_child(spacer)

	var btn_play := Button.new()
	btn_play.text = "VÀO CHƠI MỚI (TIÊN · MA · YÊU)"
	_style_wood_button(btn_play)
	btn_play.pressed.connect(func(): _open_account_modal("create"))
	vbox.add_child(btn_play)

	var btn_cont := Button.new()
	btn_cont.text = "TIẾP TỤC TU LUYỆN"
	_style_wood_button(btn_cont)
	btn_cont.pressed.connect(_quick_continue)
	vbox.add_child(btn_cont)

	var btn_acc := Button.new()
	btn_acc.text = "TÀI KHOẢN & FILE SAVE"
	_style_wood_button(btn_acc)
	btn_acc.pressed.connect(func(): _open_account_modal("saves"))
	vbox.add_child(btn_acc)

	var btn_help := Button.new()
	btn_help.text = "HƯỚNG DẪN BÀN PHÍM"
	_style_wood_button(btn_help)
	btn_help.pressed.connect(_open_help_modal)
	vbox.add_child(btn_help)

func _build_hud() -> void:
	hud_root = Control.new()
	hud_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	hud_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(hud_root)

	# Top-Left Character Panel
	var tl := PanelContainer.new()
	tl.position = Vector2(14, 14)
	tl.custom_minimum_size = Vector2(315, 0)
	tl.add_theme_stylebox_override("panel", _make_panel_style(Color(0.14, 0.1, 0.07, 0.92), Color("#c8a15a"), 2, 6))
	hud_root.add_child(tl)

	var tl_v := VBoxContainer.new()
	tl_v.add_theme_constant_override("separation", 5)
	tl.add_child(tl_v)

	var top_row := HBoxContainer.new()
	tl_v.add_child(top_row)
	hud_name_lbl = Label.new()
	hud_name_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hud_name_lbl.add_theme_font_size_override("font_size", 15)
	hud_name_lbl.add_theme_color_override("font_color", Color("#fef08a"))
	top_row.add_child(hud_name_lbl)

	var btn_logout := Button.new()
	btn_logout.text = "Đăng Xuất"
	btn_logout.add_theme_font_size_override("font_size", 11)
	_style_button(btn_logout, false, true)
	btn_logout.pressed.connect(_do_logout)
	top_row.add_child(btn_logout)

	hud_realm_lbl = Label.new()
	hud_realm_lbl.add_theme_font_size_override("font_size", 12)
	tl_v.add_child(hud_realm_lbl)

	var bars := [
		["Khí Huyết", Color("#dc2626")],
		["Linh Lực", Color("#2563eb")],
		["Tu Vi", Color("#10b981")],
	]
	for idx in range(3):
		var row := HBoxContainer.new()
		tl_v.add_child(row)
		var b := ProgressBar.new()
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.custom_minimum_size = Vector2(0, 15)
		b.show_percentage = false
		var fill := StyleBoxFlat.new()
		fill.bg_color = bars[idx][1]
		fill.set_corner_radius_all(3)
		var bg := StyleBoxFlat.new()
		bg.bg_color = Color("#17110d")
		bg.set_corner_radius_all(3)
		b.add_theme_stylebox_override("fill", fill)
		b.add_theme_stylebox_override("background", bg)
		row.add_child(b)
		var t := Label.new()
		t.custom_minimum_size = Vector2(96, 0)
		t.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		t.add_theme_font_size_override("font_size", 11)
		t.add_theme_color_override("font_color", Color("#f5ebd6"))
		row.add_child(t)
		if idx == 0:
			hud_hp_bar = b
			hud_hp_txt = t
		elif idx == 1:
			hud_mp_bar = b
			hud_mp_txt = t
		else:
			hud_tuvi_bar = b
			hud_tuvi_txt = t

	var info_row := HBoxContainer.new()
	tl_v.add_child(info_row)
	hud_stone_lbl = Label.new()
	hud_stone_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hud_stone_lbl.add_theme_font_size_override("font_size", 12)
	hud_stone_lbl.add_theme_color_override("font_color", Color("#5eead4"))
	info_row.add_child(hud_stone_lbl)
	hud_mode_lbl = Label.new()
	hud_mode_lbl.add_theme_font_size_override("font_size", 11)
	hud_mode_lbl.add_theme_color_override("font_color", Color("#e5c985"))
	info_row.add_child(hud_mode_lbl)

	# Top-Center Boss Bar
	boss_box = PanelContainer.new()
	boss_box.set_anchors_preset(Control.PRESET_CENTER_TOP)
	boss_box.position = Vector2(-210, 14)
	boss_box.custom_minimum_size = Vector2(420, 0)
	boss_box.add_theme_stylebox_override("panel", _make_panel_style(Color(0.16, 0.08, 0.07, 0.92), Color("#f59e0b"), 2, 6))
	boss_box.visible = false
	hud_root.add_child(boss_box)
	var bv := VBoxContainer.new()
	boss_box.add_child(bv)
	boss_name_lbl = Label.new()
	boss_name_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	boss_name_lbl.add_theme_font_size_override("font_size", 14)
	boss_name_lbl.add_theme_color_override("font_color", Color("#fde047"))
	bv.add_child(boss_name_lbl)
	boss_hp_bar = ProgressBar.new()
	boss_hp_bar.custom_minimum_size = Vector2(0, 14)
	boss_hp_bar.show_percentage = false
	var bfill := StyleBoxFlat.new()
	bfill.bg_color = Color("#dc2626")
	boss_hp_bar.add_theme_stylebox_override("fill", bfill)
	bv.add_child(boss_hp_bar)

	# Top-Right Map + Quick Buttons
	var tr := PanelContainer.new()
	tr.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	tr.position = Vector2(-245, 14)
	tr.custom_minimum_size = Vector2(230, 0)
	tr.add_theme_stylebox_override("panel", _make_panel_style(Color(0.14, 0.1, 0.07, 0.92), Color("#c8a15a"), 2, 6))
	hud_root.add_child(tr)
	var tr_v := VBoxContainer.new()
	tr_v.add_theme_constant_override("separation", 6)
	tr.add_child(tr_v)
	hud_map_lbl = Label.new()
	hud_map_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hud_map_lbl.add_theme_font_size_override("font_size", 14)
	hud_map_lbl.add_theme_color_override("font_color", Color("#f8e09e"))
	tr_v.add_child(hud_map_lbl)

	var tr_btns := HBoxContainer.new()
	tr_btns.alignment = BoxContainer.ALIGNMENT_CENTER
	tr_btns.add_theme_constant_override("separation", 6)
	tr_v.add_child(tr_btns)

	var b_inv := Button.new()
	b_inv.text = "[B] Hành Trang"
	b_inv.add_theme_font_size_override("font_size", 11)
	_style_button(b_inv)
	b_inv.pressed.connect(func(): _open_inventory("equip"))
	tr_btns.add_child(b_inv)

	var b_world := Button.new()
	b_world.text = "[M] Thế Giới"
	b_world.add_theme_font_size_override("font_size", 11)
	_style_button(b_world)
	b_world.pressed.connect(func(): _open_inventory("world"))
	tr_btns.add_child(b_world)

	# Bottom Skill Hotbar
	var bot := PanelContainer.new()
	bot.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	bot.position = Vector2(-430, -82)
	bot.custom_minimum_size = Vector2(860, 68)
	bot.add_theme_stylebox_override("panel", _make_panel_style(Color(0.14, 0.1, 0.07, 0.92), Color("#c8a15a"), 2, 8))
	hud_root.add_child(bot)

	var hb := HBoxContainer.new()
	hb.alignment = BoxContainer.ALIGNMENT_CENTER
	hb.add_theme_constant_override("separation", 6)
	bot.add_child(hb)

	skill_btns.clear()
	for i in range(6):
		var sb := Button.new()
		sb.custom_minimum_size = Vector2(96, 48)
		sb.add_theme_font_size_override("font_size", 11)
		_style_button(sb)
		var slot_idx := i
		sb.pressed.connect(func(): world.cast_skill(slot_idx))
		hb.add_child(sb)
		skill_btns.append(sb)

	hud_elixir_btn = Button.new()
	hud_elixir_btn.custom_minimum_size = Vector2(78, 48)
	hud_elixir_btn.add_theme_font_size_override("font_size", 11)
	_style_button(hud_elixir_btn)
	hud_elixir_btn.pressed.connect(world.use_elixir)
	hb.add_child(hud_elixir_btn)

	hud_auto_btn = Button.new()
	hud_auto_btn.text = "[T] Auto"
	hud_auto_btn.custom_minimum_size = Vector2(72, 48)
	hud_auto_btn.add_theme_font_size_override("font_size", 11)
	_style_button(hud_auto_btn)
	hud_auto_btn.pressed.connect(world.toggle_auto_farm)
	hb.add_child(hud_auto_btn)

	hud_break_btn = Button.new()
	hud_break_btn.text = "[C] Đột Phá"
	hud_break_btn.custom_minimum_size = Vector2(86, 48)
	hud_break_btn.add_theme_font_size_override("font_size", 11)
	_style_button(hud_break_btn, true)
	hud_break_btn.pressed.connect(func(): _open_inventory("realm"))
	hb.add_child(hud_break_btn)

func _build_modal_shell() -> void:
	modal_backdrop = ColorRect.new()
	modal_backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	modal_backdrop.color = Color(0.05, 0.04, 0.03, 0.68)
	modal_backdrop.visible = false
	add_child(modal_backdrop)

	var cc := CenterContainer.new()
	cc.set_anchors_preset(Control.PRESET_FULL_RECT)
	modal_backdrop.add_child(cc)

	modal_panel = PanelContainer.new()
	modal_panel.custom_minimum_size = Vector2(780, 520)
	modal_panel.add_theme_stylebox_override("panel", _make_panel_style(Color("#231912"), Color("#c8a15a"), 3, 8))
	cc.add_child(modal_panel)

	var root_v := VBoxContainer.new()
	root_v.add_theme_constant_override("separation", 10)
	modal_panel.add_child(root_v)

	var header := HBoxContainer.new()
	root_v.add_child(header)
	modal_title_lbl = Label.new()
	modal_title_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	modal_title_lbl.add_theme_font_size_override("font_size", 20)
	modal_title_lbl.add_theme_color_override("font_color", Color("#f8e09e"))
	header.add_child(modal_title_lbl)

	var close_btn := Button.new()
	close_btn.text = "Đóng [ESC]"
	_style_button(close_btn, false, true)
	close_btn.pressed.connect(_close_modal)
	header.add_child(close_btn)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root_v.add_child(scroll)

	modal_body = VBoxContainer.new()
	modal_body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	modal_body.add_theme_constant_override("separation", 10)
	scroll.add_child(modal_body)

func _build_toast() -> void:
	toast_label = Label.new()
	toast_label.set_anchors_preset(Control.PRESET_CENTER_TOP)
	toast_label.position = Vector2(-280, 86)
	toast_label.custom_minimum_size = Vector2(560, 32)
	toast_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	toast_label.add_theme_font_size_override("font_size", 15)
	toast_label.add_theme_color_override("font_outline_color", Color("#140d0a"))
	toast_label.add_theme_constant_override("outline_size", 5)
	toast_label.visible = false
	add_child(toast_label)

func _show_toast(msg: String, tone: String = "info") -> void:
	toast_label.text = msg
	var col := Color("#e2f1ea")
	if tone == "gold":
		col = Color("#fde047")
	elif tone == "danger":
		col = Color("#f87171")
	elif tone == "realm":
		col = Color("#c084fc")
	toast_label.add_theme_color_override("font_color", col)
	toast_label.visible = true
	toast_timer = 3.2

func _process(delta: float) -> void:
	if toast_timer > 0.0:
		toast_timer -= delta
		if toast_timer <= 0.0:
			toast_label.visible = false

func _unhandled_key_input(event: InputEvent) -> void:
	if not (event is InputEventKey) or not event.pressed or event.echo:
		return
	var k: Key = event.keycode
	if k == KEY_ESCAPE:
		if active_modal != "":
			_close_modal()
		elif world.logged_in:
			_open_inventory("settings")
		return

	if not world.logged_in or active_modal != "":
		return

	match k:
		KEY_SPACE:
			world.toggle_fly()
		KEY_TAB:
			world.cycle_target()
		KEY_Q:
			world.use_elixir()
		KEY_T:
			world.toggle_auto_farm()
		KEY_E, KEY_F:
			world.interact_nearby()
		KEY_B:
			_open_inventory("equip")
		KEY_C:
			_open_inventory("realm")
		KEY_M:
			_open_inventory("world")
		KEY_1, KEY_J:
			world.cast_skill(0)
		KEY_2, KEY_K:
			world.cast_skill(1)
		KEY_3, KEY_L:
			world.cast_skill(2)
		KEY_4, KEY_U:
			world.cast_skill(3)
		KEY_5, KEY_I:
			world.cast_skill(4)
		KEY_6, KEY_O:
			world.cast_skill(5)

func _show_title_screen() -> void:
	title_root.visible = true
	hud_root.visible = false
	_close_modal()

func _enter_game(acc: Dictionary) -> void:
	title_root.visible = false
	hud_root.visible = true
	_close_modal()
	world.load_account(acc)

func _do_logout() -> void:
	world.logout()
	_show_title_screen()
	_show_toast("Đã lưu & đăng xuất về Màn Hình Chính!", "info")

func _quick_continue() -> void:
	for acc in SaveManager.accounts:
		if String(acc["account_id"]) == SaveManager.last_account_id and String(acc["password_hash"]) == "":
			_enter_game(acc)
			return
	for acc in SaveManager.accounts:
		if String(acc["password_hash"]) == "":
			_enter_game(acc)
			return
	_open_account_modal("saves")

func _close_modal() -> void:
	active_modal = ""
	modal_backdrop.visible = false
	world.paused = false

func _clear_modal_body() -> void:
	for c in modal_body.get_children():
		c.queue_free()

func _open_account_modal(tab: String = "saves") -> void:
	active_modal = "account"
	active_acc_tab = tab
	modal_error_msg = ""
	world.paused = true
	modal_backdrop.visible = true
	_render_account_modal()

func _render_account_modal() -> void:
	_clear_modal_body()
	modal_title_lbl.text = "Tài Khoản · File Save · Chọn Hệ Tu Luyện"

	var tabs := HBoxContainer.new()
	tabs.add_theme_constant_override("separation", 8)
	modal_body.add_child(tabs)
	for pair in [["saves", "File Save (%d)" % SaveManager.accounts.size()], ["login", "Đăng Nhập"], ["create", "Tạo Đạo Hữu (Tiên · Ma · Yêu)"]]:
		var b := Button.new()
		b.text = pair[1]
		_style_button(b, active_acc_tab == pair[0])
		var tid: String = pair[0]
		b.pressed.connect(func():
			active_acc_tab = tid
			modal_error_msg = ""
			_render_account_modal()
		)
		tabs.add_child(b)

	if modal_error_msg != "":
		var err := Label.new()
		err.text = modal_error_msg
		err.add_theme_color_override("font_color", Color("#f87171"))
		modal_body.add_child(err)

	if active_acc_tab == "saves":
		var hint := Label.new()
		hint.text = "Tài khoản mẫu: tien_demo & ma_demo (không mật khẩu) · admin (mật khẩu: admin — Quy Khư Tiên Đế)"
		hint.add_theme_color_override("font_color", Color("#d6c39c"))
		hint.add_theme_font_size_override("font_size", 12)
		modal_body.add_child(hint)

		for acc in SaveManager.accounts:
			var card := PanelContainer.new()
			card.add_theme_stylebox_override("panel", _make_panel_style(Color("#2d2017"), Color("#7c5d33"), 1, 5))
			modal_body.add_child(card)
			var row := HBoxContainer.new()
			card.add_child(row)

			var realm: Dictionary = GameData.get_realm(int(acc["realm_index"]))
			var pdef: Dictionary = GameData.get_path_def(String(acc["path"]))
			var info := Label.new()
			info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			info.text = "%s (%s) · %s · %s · Linh Thạch: %d" % [
				String(acc["character_name"]), String(acc["username"]),
				String(pdef["name"]), String(realm["name"]), int(acc["spirit_stones"])
			]
			info.add_theme_color_override("font_color", Color("#f8ebd2"))
			row.add_child(info)

			var b_play := Button.new()
			b_play.text = "Đăng Nhập" if String(acc["password_hash"]) != "" else "Vào Chơi"
			_style_button(b_play, true)
			var acc_copy := acc.duplicate(true)
			b_play.pressed.connect(func():
				if String(acc_copy["password_hash"]) != "":
					active_acc_tab = "login"
					_render_account_modal()
				else:
					_enter_game(acc_copy)
			)
			row.add_child(b_play)

			var b_exp := Button.new()
			b_exp.text = "Xuất JSON"
			_style_button(b_exp)
			var aid := String(acc["account_id"])
			b_exp.pressed.connect(func():
				var path := SaveManager.export_account_to_file(aid)
				_show_toast("Đã xuất file save: %s" % path, "gold")
			)
			row.add_child(b_exp)

	elif active_acc_tab == "login":
		var u_in := LineEdit.new()
		u_in.placeholder_text = "Tên tài khoản (vd: admin, tien_demo, ma_demo)"
		modal_body.add_child(u_in)

		var p_in := LineEdit.new()
		p_in.placeholder_text = "Mật khẩu (admin: admin · acc khác để trống)"
		p_in.secret = true
		modal_body.add_child(p_in)

		var b_go := Button.new()
		b_go.text = "Đăng Nhập Vào Game"
		_style_button(b_go, true)
		b_go.pressed.connect(func():
			var res := SaveManager.verify_login(u_in.text, p_in.text)
			if not bool(res["ok"]):
				modal_error_msg = String(res["error"])
				_render_account_modal()
			else:
				_enter_game(res["account"])
		)
		modal_body.add_child(b_go)

	elif active_acc_tab == "create":
		var path_row := HBoxContainer.new()
		path_row.add_theme_constant_override("separation", 10)
		modal_body.add_child(path_row)

		for pid in ["tien", "ma", "yeu"]:
			var pid_str: String = String(pid)
			var pdef: Dictionary = GameData.get_path_def(pid_str)
			var pcard := PanelContainer.new()
			pcard.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			var selected: bool = (create_path_id == pid_str)
			pcard.add_theme_stylebox_override("panel", _make_panel_style(Color("#36261a") if selected else Color("#281c14"), pdef["color"] if selected else Color("#6e5330"), 2, 6))
			path_row.add_child(pcard)
			var pv := VBoxContainer.new()
			pv.alignment = BoxContainer.ALIGNMENT_CENTER
			pcard.add_child(pv)

			var preview := TextureRect.new()
			preview.texture = load(String(pdef["sprite"]))
			preview.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
			preview.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			preview.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			preview.custom_minimum_size = Vector2(150, 150)
			pv.add_child(preview)

			var b_sel := Button.new()
			b_sel.text = "%s — %s" % [String(pdef["name"]), String(pdef["title"])]
			_style_button(b_sel, selected)
			var chosen: String = pid_str
			b_sel.pressed.connect(func():
				create_path_id = chosen
				_render_account_modal()
			)
			pv.add_child(b_sel)

			var desc := Label.new()
			desc.text = String(pdef["desc"])
			desc.autowrap_mode = TextServer.AUTOWRAP_WORD
			desc.add_theme_font_size_override("font_size", 11)
			desc.add_theme_color_override("font_color", Color("#e2d3b5"))
			pv.add_child(desc)

		var u_in := LineEdit.new()
		u_in.placeholder_text = "Tên tài khoản (từ 3 ký tự)"
		modal_body.add_child(u_in)

		var c_in := LineEdit.new()
		c_in.placeholder_text = "Đạo hiệu nhân vật (vd: Hàn Lập, Thanh Vân Tử)"
		modal_body.add_child(c_in)

		var p_in := LineEdit.new()
		p_in.placeholder_text = "Mật khẩu (tùy chọn — có thể để trống)"
		p_in.secret = true
		modal_body.add_child(p_in)

		var b_create := Button.new()
		b_create.text = "Khởi Tạo Nhân Vật & Nhập Thế"
		_style_button(b_create, true)
		b_create.pressed.connect(func():
			var res := SaveManager.create_new_account(u_in.text, c_in.text, create_path_id, p_in.text)
			if not bool(res["ok"]):
				modal_error_msg = String(res["error"])
				_render_account_modal()
			else:
				_enter_game(res["account"])
		)
		modal_body.add_child(b_create)

func _open_inventory(tab: String = "equip") -> void:
	if not world.logged_in:
		return
	active_modal = "inventory"
	active_inv_tab = tab
	world.paused = true
	modal_backdrop.visible = true
	_render_inventory_modal()

func _render_inventory_modal() -> void:
	_clear_modal_body()
	var acc := world.account
	modal_title_lbl.text = "Hành Trang · Linh Thạch: %d" % int(acc["spirit_stones"])

	var tabs := HBoxContainer.new()
	tabs.add_theme_constant_override("separation", 8)
	modal_body.add_child(tabs)
	for pair in [["equip", "Trang Bị & Tiên Các"], ["realm", "16 Cảnh Giới"], ["world", "Thế Giới Huyền Hoang"], ["settings", "Tài Khoản & Đăng Xuất"]]:
		var b := Button.new()
		b.text = pair[1]
		_style_button(b, active_inv_tab == pair[0])
		var tid: String = pair[0]
		b.pressed.connect(func():
			active_inv_tab = tid
			_render_inventory_modal()
		)
		tabs.add_child(b)

	if active_inv_tab == "equip":
		var owned: Array = acc.get("owned_items", [])
		var equip: Dictionary = acc.get("equipment", {})
		for it in GameData.SHOP_ITEMS:
			var row := HBoxContainer.new()
			modal_body.add_child(row)
			var iid := String(it["id"])
			var slot := String(it["slot"])
			var is_owned := owned.has(iid)
			var is_equipped := String(equip.get(slot, "")) == iid

			var lbl := Label.new()
			lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			lbl.text = "%s — Công +%d · HP +%d · MP +%d · Thủ +%d (%d Linh Thạch)" % [
				String(it["name"]), int(it["atk"]), int(it["hp"]), int(it["mp"]), int(it["def"]), int(it["cost"])
			]
			lbl.add_theme_color_override("font_color", Color("#fde047") if is_equipped else Color("#f3e6cc"))
			row.add_child(lbl)

			var btn := Button.new()
			btn.text = "Đang Mang" if is_equipped else ("Trang Bị" if is_owned else "Thỉnh Bảo")
			btn.disabled = is_equipped
			_style_button(btn, not is_equipped)
			btn.pressed.connect(func():
				world.buy_or_equip_item(iid)
				_render_inventory_modal()
			)
			row.add_child(btn)

	elif active_inv_tab == "realm":
		var cur := int(acc["realm_index"])
		var b_up := Button.new()
		b_up.text = "ĐỘT PHÁ CẢNH GIỚI TIẾP THEO!" if world.can_breakthrough() else "Chưa đủ Tu Vi (tiếp tục farm quái hoặc bật Tụ Linh [3])"
		b_up.disabled = not world.can_breakthrough()
		_style_button(b_up, world.can_breakthrough())
		b_up.pressed.connect(func():
			if world.attempt_breakthrough():
				_render_inventory_modal()
		)
		modal_body.add_child(b_up)

		for r in GameData.REALMS:
			var idx := int(r["idx"])
			var prefix := "★ " if idx == cur else ("✓ " if idx < cur else "○ ")
			var l := Label.new()
			l.text = "%s%d. %s — Công %d · HP %d · Phi Kiếm: %d (Cần %d Tu Vi)" % [
				prefix, idx + 1, String(r["name"]), int(r["atk"]), int(r["hp"]), int(r["swords"]), int(r["req"])
			]
			l.add_theme_color_override("font_color", r["color"] if idx <= cur else Color("#8a7e6e"))
			modal_body.add_child(l)

	elif active_inv_tab == "world":
		for mid in GameData.MAP_ORDER:
			var mdef: Dictionary = GameData.MAPS[mid]
			var row := HBoxContainer.new()
			modal_body.add_child(row)
			var req := int(mdef["min_realm"])
			var unlocked := int(acc["realm_index"]) >= req
			var l := Label.new()
			l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			l.text = "%s (%s) — Yêu cầu: %s" % [String(mdef["name"]), String(mdef["subtitle"]), String(GameData.get_realm(req)["name"])]
			l.add_theme_color_override("font_color", Color("#86efac") if unlocked else Color("#f87171"))
			row.add_child(l)

			var b := Button.new()
			b.text = "Đang Ở Đây" if world.current_map_id == mid else "Truyền Tống"
			b.disabled = (world.current_map_id == mid) or not unlocked
			_style_button(b, unlocked and world.current_map_id != mid)
			var target_mid: String = mid
			b.pressed.connect(func():
				world.teleport_to_map(target_mid)
				_close_modal()
			)
			row.add_child(b)

	elif active_inv_tab == "settings":
		var b_save := Button.new()
		b_save.text = "Lưu Game Ngay"
		_style_button(b_save, true)
		b_save.pressed.connect(func():
			world.save_now()
			_show_toast("Đã lưu tiến độ tu luyện!", "gold")
		)
		modal_body.add_child(b_save)

		var b_exp := Button.new()
		b_exp.text = "Xuất File Save (.json)"
		_style_button(b_exp)
		b_exp.pressed.connect(func():
			world.save_now()
			var p := SaveManager.export_account_to_file(String(acc["account_id"]))
			_show_toast("Đã xuất file save: %s" % p, "gold")
		)
		modal_body.add_child(b_exp)

		var b_out := Button.new()
		b_out.text = "Đăng Xuất Về Màn Hình Chính"
		_style_button(b_out, false, true)
		b_out.pressed.connect(_do_logout)
		modal_body.add_child(b_out)

func _open_help_modal() -> void:
	active_modal = "help"
	world.paused = true
	modal_backdrop.visible = true
	_clear_modal_body()
	modal_title_lbl.text = "Hướng Dẫn Điều Khiển (100% Bàn Phím)"
	var lines := [
		"• A / D (hoặc ← / →): Chạy lùi / tiến 2D Side-View kiểu Ngọc Rồng Online.",
		"• W / ↑: Nhảy lên bậc đá — Bấm W lần 2 trên không (hoặc Space) để Ngự Kiếm bay tự do!",
		"• S / ↓: Tụt xuống xuyên bậc đá tầng trên, hoặc đáp nhanh xuống đất khi đang bay/rơi.",
		"• 1–6 hoặc J K L U I O: Thi triển 6 Tuyệt Kỹ (Chém kiếm khí, Chưởng sóng, Gồng Linh Khí, Vạn Kiếm, Chân Thân!).",
		"• Tab: Khóa mục tiêu quái / Boss · Q: Uống Hồi Nguyên Linh Đan · T: Tự Động Farm.",
		"• E / F: Tương tác Mặc Lão hoặc bước vào Cổng Chuyển Khu ở 2 đầu bản đồ.",
		"• B: Hành Trang & Tiên Các · C: Đột Phá 16 Cảnh Giới · M: Thế Giới Huyền Hoang.",
		"• Tài khoản mẫu: tien_demo, ma_demo (không mật khẩu) · admin / admin (Quy Khư Tiên Đế).",
	]
	for ln in lines:
		var l := Label.new()
		l.text = ln
		l.add_theme_color_override("font_color", Color("#f5ebd6"))
		modal_body.add_child(l)

func _sync_hud() -> void:
	if not world.logged_in or world.account.is_empty():
		return
	var acc := world.account
	var realm: Dictionary = GameData.get_realm(int(acc["realm_index"]))
	var pdef: Dictionary = GameData.get_path_def(String(acc["path"]))
	var st := world.stats
	var mdef: Dictionary = GameData.MAPS[world.current_map_id]

	hud_name_lbl.text = String(acc["character_name"])
	hud_realm_lbl.text = "%s · %s" % [String(realm["name"]), String(pdef["name"])]
	hud_realm_lbl.add_theme_color_override("font_color", realm["color"])

	hud_hp_bar.max_value = float(st["max_hp"])
	hud_hp_bar.value = world.player_hp
	hud_hp_txt.text = "%d/%d" % [int(ceil(world.player_hp)), int(st["max_hp"])]

	hud_mp_bar.max_value = float(st["max_mp"])
	hud_mp_bar.value = world.player_mp
	hud_mp_txt.text = "%d/%d" % [int(world.player_mp), int(st["max_mp"])]

	var req := int(realm["req"])
	if req <= 0:
		hud_tuvi_bar.max_value = 100
		hud_tuvi_bar.value = 100
		hud_tuvi_txt.text = "TIÊN ĐẾ"
	else:
		hud_tuvi_bar.max_value = float(req)
		hud_tuvi_bar.value = minf(float(req), float(acc["tu_vi"]))
		hud_tuvi_txt.text = "%d/%d" % [int(acc["tu_vi"]), req]

	hud_stone_lbl.text = "Linh Thạch: %d" % int(acc["spirit_stones"])
	hud_mode_lbl.text = "Chân Thân %.1fs" % world.player_ascend_timer if world.player_ascend_timer > 0.0 else ("Gồng Linh Khí" if world.player_charging else ("Ngự Kiếm Bay" if world.player_flying else "Công %d · Thủ %d" % [int(st["atk"]), int(st["def"])]))
	hud_map_lbl.text = "%s\n%s" % [String(mdef["name"]), String(mdef["subtitle"])]

	hud_elixir_btn.text = "[Q] Đan (%d)" % int(acc.get("elixirs", 0))
	hud_auto_btn.text = "[T] Auto: ON" if world.player_auto_farm else "[T] Auto"
	hud_break_btn.text = "[C] ĐỘT PHÁ!" if world.can_breakthrough() else "[C] Cảnh Giới"

	var skills: Array = pdef["skills"]
	for i in range(6):
		var s: Dictionary = skills[i]
		var cd := world.skill_cds[i]
		var locked := int(acc["realm_index"]) < int(s["unlock"])
		if locked:
			skill_btns[i].text = "[%s]\n%s" % [String(s["key"]), String(GameData.get_realm(int(s["unlock"]))["short"])]
		elif cd > 0.0:
			skill_btns[i].text = "[%s]\n%.1fs" % [String(s["key"]), cd]
		else:
			skill_btns[i].text = "[%s]\n%s" % [String(s["key"]), String(s.get("short", s["name"]))]

	var boss_found: Dictionary = {}
	for e in world.enemies:
		if bool(e["is_boss"]):
			boss_found = e
			break
	if not boss_found.is_empty():
		boss_box.visible = true
		boss_name_lbl.text = "%s (%d / %d)" % [String(boss_found["name"]), int(maxf(0.0, float(boss_found["hp"]))), int(boss_found["max_hp"])]
		boss_hp_bar.max_value = float(boss_found["max_hp"])
		boss_hp_bar.value = maxf(0.0, float(boss_found["hp"]))
	else:
		boss_box.visible = false
