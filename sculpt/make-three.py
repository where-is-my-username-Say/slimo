# Makes three-r128.min.js: three.js r128 with a few changes that draw exactly the same picture with less work for the processor.
# python3 make-three.py three.js out.js   (three.js: build/three.js of the npm package three 0.128.0). Afterwards: npx terser out.js -c -m --comments /license/i
import sys
s = open(sys.argv[1]).read()
def R(old, new, n=1):
    global s
    assert s.count(old) == n, (s.count(old), old[:90]); s = s.replace(old, new)

# 1. Objects that did not move keep their matrix. Before, every object of the scene was worked out again in every frame, still or not.
R("""			if (this.matrixAutoUpdate) this.updateMatrix();

			if (this.matrixWorldNeedsUpdate || force) {
				if (this.parent === null) {""", """			if (this.matrixAutoUpdate) {
				const p = this.position, q = this.quaternion, k = this.scale, m = this._was;
				if (m === undefined) {
					this._was = [p.x, p.y, p.z, q._x, q._y, q._z, q._w, k.x, k.y, k.z];
					this.updateMatrix();
				} else if (m[0] !== p.x || m[2] !== p.z || m[1] !== p.y || m[4] !== q._y || m[6] !== q._w || m[3] !== q._x || m[5] !== q._z || m[7] !== k.x || m[8] !== k.y || m[9] !== k.z) {
					m[0] = p.x; m[1] = p.y; m[2] = p.z; m[3] = q._x; m[4] = q._y; m[5] = q._z; m[6] = q._w; m[7] = k.x; m[8] = k.y; m[9] = k.z;
					this.updateMatrix();
				}
			} else this._was = undefined;

			if (this.matrixWorldNeedsUpdate || force) {
				if (this.parent === null) {""")
# A new parent means a new place in the world.
R("""				object.parent = this;
				this.children.push(object);
				object.dispatchEvent(_addedEvent);""", """				object.parent = this;
				object.matrixWorldNeedsUpdate = true;
				this.children.push(object);
				object.dispatchEvent(_addedEvent);""")

# 2. Which buffers belong to a shape changes only through setAttribute and deleteAttribute, so they count it, and nobody has to compare them all for every draw.
R("""		setAttribute(name, attribute) {
			this.attributes[name] = attribute;""", """		setAttribute(name, attribute) {
			this._turn = (this._turn || 0) + 1;
			this.attributes[name] = attribute;""")
R("""		deleteAttribute(name) {
			delete this.attributes[name];""", """		deleteAttribute(name) {
			this._turn = (this._turn || 0) + 1;
			delete this.attributes[name];""")
R("""				updateBuffers = needsUpdate(geometry, index);
				if (updateBuffers) saveCache(geometry, index);""", """				if (state.turn !== geometry._turn || state.bag !== geometry.attributes || state.index !== index) {
					updateBuffers = needsUpdate(geometry, index);
					if (updateBuffers) saveCache(geometry, index);
					state.turn = geometry._turn;
					state.bag = geometry.attributes;
				}""")
# 3. The same for crowds: their buffers were connected again for every single draw.
R("""			if (object.isInstancedMesh === true) {
				updateBuffers = true;
			}

			if (index !== null) {""", """			if (object.isInstancedMesh === true) {
				const a = attributes.get(object.instanceMatrix), c = object.instanceColor === null ? undefined : attributes.get(object.instanceColor);
				const am = a === undefined ? null : a.buffer, cm = c === undefined ? null : c.buffer;
				if (vaoAvailable !== true || am === null || currentState.crowd !== am || currentState.crowdColor !== cm) {
					updateBuffers = true;
					currentState.crowd = am;
					currentState.crowdColor = cm;
				}
			}

			if (index !== null) {""")
R("""				attributes: {},
				index: null
			};
		}

		function needsUpdate""", """				attributes: {},
				index: null,
				turn: -1,
				bag: null,
				crowd: null,
				crowdColor: null
			};
		}

		function needsUpdate""")
# 4. A buffer that is on the graphics chip and did not change is known at a glance.
R("""			if (attribute.isInterleavedBufferAttribute) attribute = attribute.data;
			const data = buffers.get(attribute);

			if (data === undefined) {
				buffers.set(attribute, createBuffer(attribute, bufferType));""", """			if (attribute.isInterleavedBufferAttribute) attribute = attribute.data;
			if (attribute._at === buffers && attribute._up === attribute.version) return;
			attribute._at = buffers;
			attribute._up = attribute.version;
			const data = buffers.get(attribute);

			if (data === undefined) {
				buffers.set(attribute, createBuffer(attribute, bufferType));""")
R("""			if (data) {
				gl.deleteBuffer(data.buffer);
				buffers.delete(attribute);""", """			attribute._at = null;

			if (data) {
				gl.deleteBuffer(data.buffer);
				buffers.delete(attribute);""")
R("""			for (const name in geometryAttributes) {
				attributes.update(geometryAttributes[name], gl.ARRAY_BUFFER);
			} // morph targets


			const morphAttributes = geometry.morphAttributes;""", """			if (geometry._listTurn !== geometry._turn || geometry._listBag !== geometryAttributes) {
				geometry._list = Object.values(geometryAttributes);
				geometry._listTurn = geometry._turn;
				geometry._listBag = geometryAttributes;
			}

			const list = geometry._list;

			for (let i = 0, l = list.length; i < l; i++) {
				attributes.update(list[i], gl.ARRAY_BUFFER);
			} // morph targets


			const morphAttributes = geometry.morphAttributes;""")
# 5. The matrices of an object are nearly always new, so they are sent without being compared first.
R("""			if (arraysEqual(cache, elements)) return;
			mat4array.set(elements);
			gl.uniformMatrix4fv(this.addr, false, mat4array);
			copyArray(cache, elements);""", """			let same = cache.length === 16;
			for (let i = 0; i < 16; i++) {
				const e = elements[i];
				if (cache[i] !== e) {
					same = false;
					cache[i] = e;
				}
				mat4array[i] = e;
			}
			if (same) return;
			gl.uniformMatrix4fv(this.addr, false, mat4array);""")
R("""			if (arraysEqual(cache, elements)) return;
			mat3array.set(elements);
			gl.uniformMatrix3fv(this.addr, false, mat3array);
			copyArray(cache, elements);""", """			let same = cache.length === 9;
			for (let i = 0; i < 9; i++) {
				const e = elements[i];
				if (cache[i] !== e) {
					same = false;
					cache[i] = e;
				}
				mat3array[i] = e;
			}
			if (same) return;
			gl.uniformMatrix3fv(this.addr, false, mat3array);""")

# 6. Soft shadows by the graphics chip itself. The old way read the shadow map 16 times for every pixel and compared by hand. The chip
# compares and blends four neighbours in one reading, so four readings at the right places give the same sum of the same 16 points.
R("float getShadow( sampler2D shadowMap, vec2 shadowMapSize,", "#if __VERSION__ >= 300\\n\\tfloat getShadow( highp sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {\\n\\t\\thighp vec3 at = shadowCoord.xyz / shadowCoord.w;\\n\\t\\tat.z += shadowBias;\\n\\t\\tif ( at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0 || at.z > 1.0 ) return 1.0;\\n\\t\\thighp vec2 t = 1.0 / shadowMapSize, f = fract( at.xy * shadowMapSize + 0.5 ), o = at.xy - f * t;\\n\\t\\tvec2 w0 = 2.0 - f, w1 = 1.0 + f;\\n\\t\\thighp vec2 a = o + ( 1.0 / w0 - 1.0 ) * t, b = o + ( f / w1 + 1.0 ) * t;\\n\\t\\treturn ( w0.x * w0.y * texture( shadowMap, vec3( a, at.z ) ) + w1.x * w0.y * texture( shadowMap, vec3( b.x, a.y, at.z ) ) + w0.x * w1.y * texture( shadowMap, vec3( a.x, b.y, at.z ) ) + w1.x * w1.y * texture( shadowMap, vec3( b, at.z ) ) ) * ( 1.0 / 9.0 );\\n\\t}\\n\\t#endif\\n\\tfloat getShadow( sampler2D shadowMap, vec2 shadowMapSize,")
R("\\n\\t\\tuniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];", "\\n\\t\\t#if __VERSION__ >= 300\\n\\t\\t\\tuniform highp sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];\\n\\t\\t#else\\n\\t\\t\\tuniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];\\n\\t\\t#endif")
R("""				const shadowMap = light.shadow && light.shadow.map ? light.shadow.map.texture : null;""", """				const shadowMap = light.shadow && light.shadow.map ? light.isDirectionalLight && light.shadow.map.depthTexture || light.shadow.map.texture : null;""")
R("""				_renderer.setRenderTarget(shadow.map);

				_renderer.clear();

				const viewportCount""", """				const chip = _capabilities.isWebGL2 && light.isDirectionalLight === true;

				if (chip && !shadow.map.depthTexture) {
					const depth = new DepthTexture(shadow.map.width, shadow.map.height, UnsignedIntType);
					depth.magFilter = depth.minFilter = LinearFilter;
					depth.compares = true;
					shadow.map.depthTexture = depth;
				}

				_renderer.setRenderTarget(shadow.map);

				_renderer.clear();

				const viewportCount""")
R("""			result.clipShadows = material.clipShadows;""", """			if (_capabilities.isWebGL2 && light.isDirectionalLight === true) result.colorWrite = false; // Only the distance is read.
			result.clipShadows = material.clipShadows;""")
R("""		function setTextureParameters(textureType, texture, supportsMips) {
""", """		function setTextureParameters(textureType, texture, supportsMips) {
			if (texture.compares === true) {
				_gl.texParameteri(textureType, _gl.TEXTURE_COMPARE_MODE, _gl.COMPARE_REF_TO_TEXTURE);
				_gl.texParameteri(textureType, _gl.TEXTURE_COMPARE_FUNC, _gl.LEQUAL);
			}

""")
R("""			textures.safeSetTexture2D(v[i] || emptyTexture, units[i]);""", """			textures.safeSetTexture2D(v[i] || (this.shadow ? noShadow() : emptyTexture), units[i]);""")
R("""	function setValueT1Array(gl, v, textures) {""", """	let noShadowMap = null; // For a light whose shadows were never drawn: everything is lit.

	function noShadow() {
		if (noShadowMap === null) {
			noShadowMap = new DepthTexture(1, 1, UnsignedIntType);
			noShadowMap.fill = new Uint32Array([0xffffffff]);
			noShadowMap.magFilter = noShadowMap.minFilter = LinearFilter;
			noShadowMap.compares = true;
			noShadowMap.needsUpdate = true;
		}

		return noShadowMap;
	}

	function setValueT1Array(gl, v, textures) {""")
R("""		this.size = activeInfo.size;
		this.setValue = getPureArraySetter(activeInfo.type); // this.path = activeInfo.name;""", """		this.size = activeInfo.size;
		this.shadow = activeInfo.type === 0x8b62;
		this.setValue = getPureArraySetter(activeInfo.type); // this.path = activeInfo.name;""")
R("image.width, image.height, 0, glFormat, glType, null);", "image.width, image.height, 0, glFormat, glType, texture.fill || null);")
open(sys.argv[2], 'w').write(s)
