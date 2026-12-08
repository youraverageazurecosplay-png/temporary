/* eslint-disable */

// Due to an impossible-to-fix bug in electron forge, this file will actually be executed and loaded twice. For this reason, we can not use const. - Jason 2025-06-27

var INF = 90000000000000;

// defaults
var default_radius = 2.5;
var default_speed = 0.28;
var default_steer = 0.022;
var default_gravity = -9;
var default_cameraDownAngle = 0.3;
var default_cameraRightAngle = 0;
var default_jumpSpeed = 1;
var default_jumpHeight = 1;

// current
var speed;// = default_speed;
var steer;// = default_steer;
var gravity;

var jumpSpeed;
var jumpHeight;

var radius;// = default_radius;
var cameraDownAngle;// = default_cameraDownAngle;
var cameraRightAngle;// = default_cameraRightAngle;
var plane_cam_d = null;
var plane_cam_cd = null;

// solved
var cam_horizontal = 0;
var cam_vertical = 0;
var cam_depression = 0;

var isSpinLocked = false

var cc = {
	default: {},
	monkey: {},
	set_default: function() {
		this.default["camera.maxZ"] = () => {return 1000};
		this.default["camera.fov mul2"] = () => {return 1};
		this.default["light.intensity"] = () => {return 1};
		this.default["headlamp.intensity"] = () => {return 0};
		this.default["headlamp.range"] = () => {return 20};
		this.default["radius"] = () => {return default_radius;};
		this.default["cameraDownAngle"] = () => {return default_cameraDownAngle;};
		this.default["cameraRightAngle"] = () => {return default_cameraRightAngle;};
		this.default["jumpSpeed"] = () => {return default_jumpSpeed;};
		this.default["jumpHeight"] = () => {return default_jumpHeight;};
		this.default["speed"] = () => {return default_speed};
		this.default["steer"] = () => {return default_steer};
		this.default["isSpinLocked"] = () => {return false}
		this.default["player.scaling"] = () => {return {x: 1, y: 0.16, z: 1}};
		this.default["scene.clearColor"] = () => {return new BABYLON.Color4(0,0,0,1)};
		this.default["scene.ambientColor"] = () => {return new BABYLON.Color4(1,1,1,1)};
		this.default["light.diffuse"] = () => {return new BABYLON.Color4(1, 1, 1, 1)};
		this.default["light.specular"] = () => {return new BABYLON.Color3(1, 1, 1)};
		this.default["light.groundColor"] = () => {return new BABYLON.Color3(0, 0, 0)};
		this.default["gravity"] = () => {return {x: 0, y: -9, z: 0}};
		this.default["camera.upVector"] = () => {return {x: 0, y: 1, z: 0}};
	},
	set_monkey: function(key, val) {
		const isBabylonVector3 = (val._x != null) && (val._y != null) && (val._z != null);
		this.monkey[key] = isBabylonVector3 ? window.tsTriggers.getUnderscoreAddedToVector3(val) : val;
	},
	get: function(const_key, top_vec = null) {
		let vec = this.default[const_key]();
		// scalar
		if (Object.keys(vec).length == 0) {
			if (top_vec != null) return top_vec;
			if (this.monkey[const_key] != null) return this.monkey[const_key];
			return vec;
		}

		// vector
		let is_color = ((vec.r) && (vec.g) && (vec.b));
		let arr = [this.monkey[const_key], top_vec];
		if (is_color) {
			for (var i=0;i<2;i++) {
				let ar = arr[i];
				if (ar) {
					vec = ar;
				}
			}
		} else {
			for (let key in vec) {
				for (var i=0;i<2;i++) {
					let ar = arr[i];
					if ((ar != null) && (ar[key] != null)) {
						vec[key] = ar[key];
					}
				}
			}
		}
		return vec;
	},
	refresh: function() {
		plane_cam_d = null;
		plane_cam_cd = null;
		camera.maxZ = this.get("camera.maxZ");
		light.intensity = this.get("light.intensity");
		window.tsTriggers.setHeadlampIntensity(this.get("headlamp.intensity"));
		window.tsTriggers.setHeadlampRange(this.get("headlamp.range"));
		radius = this.get("radius");
		cameraDownAngle = this.get("cameraDownAngle");
		cameraRightAngle = this.get("cameraRightAngle");
		speed = this.get("speed");
		steer = this.get("steer");

		const playerScaling = window.tsTriggers.getUnderscoreRemovedFromVector3(this.get("player.scaling"));
		const adjustedScaling = new BABYLON.Vector3(playerScaling.x, playerScaling.y / 0.16, playerScaling.z);
		window.tsTriggers.setPlayerScaling(adjustedScaling)

		scene.clearColor = this.get("scene.clearColor");
		scene.ambientColor = this.get("scene.ambientColor");
		light.diffuse = this.get("light.diffuse");
		light.specular = this.get("light.specular");
		light.groundColor = this.get("light.groundColor");
		jumpSpeed = this.get("jumpSpeed");
		jumpHeight = this.get("jumpHeight");
		isSpinLocked = this.get("isSpinLocked");
		a.fov_mul2(null);
		a.g(null, null, null);
		a.d(null, null, null);
		a.t(null, null, null);
		a.cam_d(null);
		a.cur_d(null);
		a.cur_cd(null);
	},
	hard_reset: function() {
		cc.monkey = {};
	}
};
cc.set_default();