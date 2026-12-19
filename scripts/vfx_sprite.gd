class_name VfxSprite
extends Sprite2D

const SHEETS: Dictionary = {
	"slash": {"path": "res://assets/na/fx/slash.png", "frames": 4, "scale": 2.6, "dur": 0.24},
	"circular_slash": {"path": "res://assets/na/fx/circular_slash.png", "frames": 4, "scale": 3.0, "dur": 0.28},
	"claw": {"path": "res://assets/na/fx/claw.png", "frames": 4, "scale": 2.8, "dur": 0.25},
	"thunder": {"path": "res://assets/na/fx/thunder.png", "frames": 8, "scale": 3.6, "dur": 0.45},
	"ice": {"path": "res://assets/na/fx/ice.png", "frames": 10, "scale": 2.9, "dur": 0.55},
	"flam": {"path": "res://assets/na/fx/flam.png", "frames": 8, "scale": 2.8, "dur": 0.45},
	"explosion": {"path": "res://assets/na/fx/explosion.png", "frames": 9, "scale": 2.8, "dur": 0.45},
	"rock_spike": {"path": "res://assets/na/fx/rock_spike.png", "frames": 9, "scale": 2.1, "dur": 0.5},
	"water_pillar": {"path": "res://assets/na/fx/water_pillar.png", "frames": 9, "scale": 2.6, "dur": 0.5},
	"circle_spark": {"path": "res://assets/na/fx/circle_spark.png", "frames": 6, "scale": 2.6, "dur": 0.38},
	"circle_orange": {"path": "res://assets/na/fx/circle_orange.png", "frames": 4, "scale": 2.8, "dur": 0.35},
	"aura": {"path": "res://assets/na/fx/aura.png", "frames": 5, "scale": 2.8, "dur": 0.45},
	"boost": {"path": "res://assets/na/fx/boost.png", "frames": 8, "scale": 2.4, "dur": 0.45},
	"shield": {"path": "res://assets/na/fx/shield.png", "frames": 6, "scale": 2.8, "dur": 0.5},
}

var _elapsed: float = 0.0
var _duration: float = 0.3
var _total_frames: int = 4

static func spawn(parent: Node, kind: String, pos: Vector2, rot: float = 0.0, scale_mult: float = 1.0) -> VfxSprite:
	var spec: Dictionary = SHEETS.get(kind, SHEETS["slash"])
	var fx := VfxSprite.new()
	fx.texture = load(String(spec["path"]))
	fx.hframes = int(spec["frames"])
	fx.vframes = 1
	fx._total_frames = int(spec["frames"])
	fx._duration = float(spec["dur"])
	var sc: float = float(spec["scale"]) * scale_mult
	fx.scale = Vector2(sc, sc)
	fx.position = pos
	fx.rotation = rot
	fx.z_index = 20
	parent.add_child(fx)
	return fx

func _process(delta: float) -> void:
	_elapsed += delta
	if _elapsed >= _duration:
		queue_free()
		return
	var prog := clampf(_elapsed / _duration, 0.0, 0.999)
	frame = mini(_total_frames - 1, int(prog * _total_frames))
