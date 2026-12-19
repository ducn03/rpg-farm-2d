extends Node

const SAVE_PATH := "user://tu_tien_ky_accounts_v1.json"

var accounts: Array[Dictionary] = []
var last_account_id: String = ""

func _ready() -> void:
	load_all()
	ensure_sample_accounts(false)

func _hash_pwd(pwd: String) -> String:
	if pwd.strip_edges() == "":
		return ""
	return pwd.sha256_text()

func _make_account(
	account_id: String,
	username: String,
	character_name: String,
	path_id: String,
	password: String,
	realm_index: int = 0,
	tu_vi: int = 0,
	spirit_stones: int = 120,
	map_id: String = "thanhvan"
) -> Dictionary:
	var pdef: Dictionary = GameData.get_path_def(path_id)
	var default_wpn: String = String(pdef["default_wpn"])
	var owned: Array = [default_wpn]
	var equip: Dictionary = {
		"weapon": default_wpn,
		"armor": "",
		"pendant": "",
		"relic": "",
		"mount": "",
		"boots": "",
	}
	if realm_index >= 15:
		owned = ["wpn_qingfeng", "wpn_blood_blade", "wpn_purple_thunder", "wpn_quykhu", "arm_xuanwu", "pen_jade", "rel_bagua", "mnt_jade_sword", "bot_wind"]
		equip = {
			"weapon": "wpn_quykhu",
			"armor": "arm_xuanwu",
			"pendant": "pen_jade",
			"relic": "rel_bagua",
			"mount": "mnt_jade_sword",
			"boots": "bot_wind",
		}
	return {
		"account_id": account_id,
		"username": username,
		"character_name": character_name,
		"path": path_id,
		"password_hash": _hash_pwd(password),
		"realm_index": realm_index,
		"tu_vi": tu_vi,
		"spirit_stones": spirit_stones,
		"elixirs": 10 if realm_index >= 15 else 5,
		"kills": 0,
		"boss_kills": 0,
		"map_id": map_id,
		"owned_items": owned,
		"equipment": equip,
		"updated_at": Time.get_datetime_string_from_system(),
	}

func ensure_sample_accounts(force_restore: bool = false) -> void:
	var samples := [
		_make_account("sample_tien", "tien_demo", "Thanh Vân Kiếm Tiên", "tien", "", 2, 420, 480, "thanhvan"),
		_make_account("sample_ma", "ma_demo", "Huyết Ảnh Ma Tôn", "ma", "", 2, 420, 480, "thanhvan"),
		_make_account("sample_admin", "admin", "Huyền Thiên Tiên Đế", "tien", "admin", 15, 999999, 99999, "thanhvan"),
	]
	var changed := false
	for s in samples:
		var idx := _find_index_by_username(String(s["username"]))
		if idx == -1:
			accounts.append(s)
			changed = true
		elif force_restore:
			accounts[idx] = s
			changed = true
	if changed:
		save_all()

func _find_index_by_id(account_id: String) -> int:
	for i in range(accounts.size()):
		if String(accounts[i].get("account_id", "")) == account_id:
			return i
	return -1

func _find_index_by_username(username: String) -> int:
	var low := username.strip_edges().to_lower()
	for i in range(accounts.size()):
		if String(accounts[i].get("username", "")).to_lower() == low:
			return i
	return -1

func load_all() -> void:
	accounts.clear()
	if not FileAccess.file_exists(SAVE_PATH):
		return
	var f := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if f == null:
		return
	var parsed = JSON.parse_string(f.get_as_text())
	f.close()
	if typeof(parsed) == TYPE_DICTIONARY:
		last_account_id = String(parsed.get("last_account_id", ""))
		var raw_list = parsed.get("accounts", [])
		if typeof(raw_list) == TYPE_ARRAY:
			for item in raw_list:
				if typeof(item) == TYPE_DICTIONARY:
					accounts.append(item)

func save_all() -> void:
	var payload := {
		"version": 1,
		"last_account_id": last_account_id,
		"accounts": accounts,
	}
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f != null:
		f.store_string(JSON.stringify(payload, "\t"))
		f.close()

func upsert_account(acc: Dictionary) -> void:
	acc["updated_at"] = Time.get_datetime_string_from_system()
	var idx := _find_index_by_id(String(acc.get("account_id", "")))
	if idx == -1:
		accounts.append(acc)
	else:
		accounts[idx] = acc.duplicate(true)
	last_account_id = String(acc.get("account_id", ""))
	save_all()

func verify_login(username: String, password: String) -> Dictionary:
	var idx := _find_index_by_username(username)
	if idx == -1:
		return {"ok": false, "error": "Không tìm thấy tài khoản '%s'." % username}
	var acc := accounts[idx]
	var stored := String(acc.get("password_hash", ""))
	if stored != "" and stored != _hash_pwd(password):
		return {"ok": false, "error": "Sai mật khẩu! (Acc mẫu admin dùng mật khẩu: admin)"}
	return {"ok": true, "account": acc.duplicate(true)}

func create_new_account(username: String, character_name: String, path_id: String, password: String) -> Dictionary:
	var clean_user := username.strip_edges()
	var clean_char := character_name.strip_edges()
	if clean_user.length() < 3:
		return {"ok": false, "error": "Tên tài khoản phải từ 3 ký tự trở lên."}
	if clean_char.length() < 2:
		clean_char = clean_user
	if _find_index_by_username(clean_user) != -1:
		return {"ok": false, "error": "Tài khoản '%s' đã tồn tại!" % clean_user}
	var acc_id := "acc_%d_%d" % [Time.get_unix_time_from_system(), randi() % 9999]
	var acc := _make_account(acc_id, clean_user, clean_char, path_id, password, 0, 0, 120, "thanhvan")
	upsert_account(acc)
	return {"ok": true, "account": acc.duplicate(true)}

func delete_account(account_id: String) -> void:
	var idx := _find_index_by_id(account_id)
	if idx != -1:
		accounts.remove_at(idx)
		save_all()

func export_account_to_file(account_id: String) -> String:
	var idx := _find_index_by_id(account_id)
	if idx == -1:
		return ""
	var acc := accounts[idx]
	DirAccess.make_dir_recursive_absolute("user://exports")
	var fname := "user://exports/tutienky_%s_%s.json" % [String(acc["username"]), String(acc["path"])]
	var f := FileAccess.open(fname, FileAccess.WRITE)
	if f == null:
		return ""
	f.store_string(JSON.stringify(acc, "\t"))
	f.close()
	return ProjectSettings.globalize_path(fname)

func import_account_from_json_text(raw: String) -> Dictionary:
	var parsed = JSON.parse_string(raw)
	if typeof(parsed) != TYPE_DICTIONARY or not parsed.has("username") or not parsed.has("path"):
		return {"ok": false, "error": "File JSON không đúng định dạng save Tu Tiên Ký."}
	if not parsed.has("account_id"):
		parsed["account_id"] = "imp_%d" % Time.get_unix_time_from_system()
	upsert_account(parsed)
	return {"ok": true, "account": parsed.duplicate(true)}
