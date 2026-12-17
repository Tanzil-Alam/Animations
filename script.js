     import * as THREE from 'three';
        import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

        const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
        const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
        const rng = s => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
        const R = rng(1717);
        const V = (x, y, z) => new THREE.Vector3(x, y, z);

        let W = innerWidth, H = innerHeight;
        const canvas = document.getElementById('gl');
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(W, H);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        const UPX = { value: renderer.getPixelRatio() * H };

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0xffffff);
        scene.fog = new THREE.Fog(0xffffff, 28, 60);

        const cam = new THREE.PerspectiveCamera(42, W / H, 0.05, 200);
        const hemi = new THREE.HemisphereLight(0xffffff, 0x8a5337, 0);
        scene.add(hemi);
        const key = new THREE.DirectionalLight(0xffffff, 0);
        key.position.set(6, 10, 5);
        scene.add(key);

        const BR = [], TIPS = [];
        let SMAX = 0;

        function grow(p, d, len, rad, depth, s0) {
            const steps = depth < 2 ? 10 : depth < 5 ? 6 : 3, pts = [p.clone()], ss_ = [s0];
            let cur = p.clone(), dir = d.clone();
            for (let i = 1; i <= steps; i++) {
                const wig = depth < 2 ? .16 : .32;
                dir.add(V((R() - .5) * wig, (R() - .5) * wig, (R() - .5) * wig));
                if (depth < 2) dir.add(V(Math.sin(i * .8 + depth) * .17, .04, Math.cos(i * .6) * .1));
                else if (depth < 6) dir.add(V(dir.x, 0, dir.z).normalize().multiplyScalar(.06)).add(V(0, .03, 0));
                else dir.add(V(0, -.035, 0));
                dir.normalize();
                cur = cur.clone().add(dir.clone().multiplyScalar(len / steps));
                pts.push(cur);
                ss_.push(s0 + len * i / steps);
            }
            const s1 = s0 + len;
            SMAX = Math.max(SMAX, s1);
            BR.push({ pts, ss: ss_, r0: rad, r1: rad * .68, depth });
            if (depth >= 9 || rad < .006) {
                TIPS.push({ p: cur, s: s1, d: dir.clone(), depth });
                return;
            }
            const n = depth === 0 ? 3 : depth < 3 ? 3 : R() < .38 ? 3 : 2;
            for (let i = 0; i < n; i++) {
                const axis = V(R() - .5, R() - .5, R() - .5).cross(dir).normalize();
                const ang = (depth === 0 ? .55 : .42) + R() * .45;
                const nd = dir.clone().applyAxisAngle(axis, ang).applyAxisAngle(dir, i * 2.1 + R());
                if (depth < 4) nd.y = Math.max(nd.y, .12);
                nd.normalize();
                grow(cur, nd, len * (.7 + R() * .12), rad * (.6 + R() * .08), depth + 1, s1);
            }
            if (depth >= 4 && depth < 8 && R() < .7) {
                const k = 1 + (R() * (pts.length - 2) | 0);
                const nd = dir.clone().applyAxisAngle(V(R() - .5, R() - .5, R() - .5).normalize(), .9).normalize();
                grow(pts[k], nd, len * .55, rad * .45, depth + 2, ss_[k]);
            }
        }
        grow(V(0, .2, 0), V(.12, 1, .05).normalize(), 1.55, .34, 0, 0);
        const norm = s => s / SMAX;

        const U = { uGrow: { value: 0 }, uWood: { value: 0 }, uBloom: { value: 0 }, uTime: { value: 0 } };
        {
            const pos = [], aS = [], aD = [];
            for (const b of BR) for (let i = 1; i < b.pts.length; i++) {
                const a = b.pts[i - 1], c = b.pts[i];
                pos.push(a.x, a.y, a.z, c.x, c.y, c.z);
                aS.push(norm(b.ss[i - 1]), norm(b.ss[i]));
                aD.push(b.depth, b.depth);
            }
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
            g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
            g.setAttribute('aD', new THREE.Float32BufferAttribute(aD, 1));
            const m = new THREE.ShaderMaterial({
                uniforms: U,
                transparent: true,
                depthWrite: false,
                blending: THREE.NormalBlending,
                vertexShader: `attribute float aS; attribute float aD; varying float vS; varying float vD; void main(){ vS=aS; vD=aD; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
                fragmentShader: `uniform float uGrow; uniform float uWood; varying float vS; varying float vD;
      void main(){ if(vS>uGrow) discard;
        float front = smoothstep(.06,0.,uGrow-vS);
        vec3 lineCol = mix(vec3(0.0,0.48,0.14), vec3(0.0,0.72,0.22), front);
        float wood = step(vS,uWood);
        vec3 bark = vec3(0.55,0.28,0.14);
        float a = mix(.82, 1.0, front) * (vD>6.?.88:1.0);
        gl_FragColor = vec4(mix(lineCol, bark, wood), mix(a, vD>5.? .95 : 0., wood)); }`
            });
            scene.add(new THREE.LineSegments(g, m));
        }

        function tube(b) {
            const curve = new THREE.CatmullRomCurve3(b.pts), seg = b.pts.length * 3, rs = b.depth < 2 ? 10 : 7;
            const g = new THREE.TubeGeometry(curve, seg, 1, rs, false);
            const p = g.attributes.position, aS = new Float32Array(p.count), np = g.attributes.normal;
            for (let i = 0; i <= seg; i++) {
                const u = i / seg, r = lerp(b.r0, b.r1, u), c = curve.getPointAt(u);
                for (let j = 0; j <= rs; j++) {
                    const k = i * (rs + 1) + j;
                    p.setXYZ(k, c.x + np.getX(k) * r, c.y + np.getY(k) * r, c.z + np.getZ(k) * r);
                    aS[k] = norm(lerp(b.ss[0], b.ss[b.ss.length - 1], u));
                }
            }
            g.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
            g.computeVertexNormals();
            return g;
        }

        const barkTex = (() => {
            const c = document.createElement('canvas');
            c.width = 256;
            c.height = 256;
            const x = c.getContext('2d'), r = rng(3);
            x.fillStyle = '#8a5236';
            x.fillRect(0, 0, 256, 256);
            for (let i = 0; i < 700; i++) {
                x.strokeStyle = `rgba(${r() < .5 ? '65,34,20' : '185,125,92'},${.35 + r() * .4})`;
                x.lineWidth = 1 + r() * 2.5;
                const xx = r() * 256;
                x.beginPath();
                x.moveTo(xx, r() * 256);
                x.lineTo(xx + (r() - .5) * 8, r() * 256);
                x.stroke();
            }
            const t = new THREE.CanvasTexture(c);
            t.wrapS = t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(3, 2);
            t.colorSpace = THREE.SRGBColorSpace;
            return t;
        })();

        const wireM = new THREE.ShaderMaterial({
            uniforms: U,
            wireframe: true,
            transparent: true,
            depthWrite: false,
            blending: THREE.NormalBlending,
            vertexShader: `attribute float aS; varying float vS; void main(){ vS=aS; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
            fragmentShader: `uniform float uGrow; uniform float uWood; varying float vS; void main(){ if(vS>uGrow || vS<uWood) discard; float f=smoothstep(.05,0.,uGrow-vS); gl_FragColor=vec4(vec3(0.0,0.52,0.16), .48 + .35*f); }`
        });

        const barkM = new THREE.MeshStandardMaterial({
            map: barkTex,
            color: 0xe6b595,
            roughness: .82,
            metalness: 0
        });
        barkM.onBeforeCompile = sh => {
            sh.uniforms.uWood = U.uWood;
            sh.vertexShader = 'attribute float aS; varying float vS;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS;');
            sh.fragmentShader = 'uniform float uWood; varying float vS;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (vS > uWood) discard;');
        };
        for (const b of BR) if (b.depth <= 5) {
            const g = tube(b);
            scene.add(new THREE.Mesh(g, barkM));
            if (b.depth <= 2) scene.add(new THREE.Mesh(g, wireM));
        }

        const flowerTex = (() => {
            const c = document.createElement('canvas');
            c.width = c.height = 64;
            const x = c.getContext('2d');
            x.translate(32, 32);
            for (let i = 0; i < 5; i++) {
                x.save();
                x.rotate(i * Math.PI * 2 / 5);
                const g = x.createLinearGradient(0, 0, 0, -28);
                g.addColorStop(0, '#c8c8c8');
                g.addColorStop(.45, '#f2f2f2');
                g.addColorStop(1, '#ffffff');
                x.fillStyle = g;
                x.beginPath();
                x.moveTo(0, -2);
                x.bezierCurveTo(-13, -10, -11, -27, -3, -29);
                x.lineTo(0, -25);
                x.lineTo(3, -29);
                x.bezierCurveTo(11, -27, 13, -10, 0, -2);
                x.fill();
                x.restore();
            }
            x.fillStyle = '#8a8a8a';
            x.beginPath();
            x.arc(0, 0, 4, 0, 7);
            x.fill();
            x.fillStyle = '#ffd040';
            for (let i = 0; i < 8; i++) {
                const a = i / 8 * 6.283;
                x.beginPath();
                x.arc(Math.cos(a) * 7, Math.sin(a) * 7, 1.3, 0, 7);
                x.fill();
            }
            const t = new THREE.CanvasTexture(c);
            t.colorSpace = THREE.SRGBColorSpace;
            return t;
        })();

        const PINKS = ['#eb4d8a', '#f05e96', '#f26fa2', '#f582ae', '#f796bc', '#f9a9c8', '#fbbcd4', '#fccee0', '#e8568f', '#e34482'].map(h => new THREE.Color(h));
        const BLOS = [];
        for (const tp of TIPS) {
            const n = tp.depth >= 8 ? 3 : 2;
            for (let i = 0; i < n; i++) BLOS.push([tp.p.x + (R() - .5) * .32, tp.p.y + (R() - .35) * .24, tp.p.z + (R() - .5) * .32, norm(tp.s), R()]);
        }
        for (const b of BR) if (b.depth >= 6) for (let i = 1; i < b.pts.length; i++) if (R() < .3) {
            const p = b.pts[i];
            BLOS.push([p.x + (R() - .5) * .2, p.y + (R() - .5) * .16, p.z + (R() - .5) * .2, norm(b.ss[i]), R()]);
        }
        {
            const g = new THREE.BufferGeometry(), pos = new Float32Array(BLOS.length * 3), aS = new Float32Array(BLOS.length), aR = new Float32Array(BLOS.length), aC = new Float32Array(BLOS.length * 3);
            BLOS.forEach((b, i) => {
                pos[i * 3] = b[0];
                pos[i * 3 + 1] = b[1];
                pos[i * 3 + 2] = b[2];
                aS[i] = b[3];
                aR[i] = b[4];
                const k = (Math.floor(b[0] * 1.6) * 7 + Math.floor(b[1] * 1.6) * 13 + Math.floor(b[2] * 1.6) * 5 + (R() < .35 ? (R() * 4 | 0) : 0)) % PINKS.length, c = PINKS[(k + PINKS.length) % PINKS.length];
                aC[i * 3] = c.r;
                aC[i * 3 + 1] = c.g;
                aC[i * 3 + 2] = c.b;
            });
            g.setAttribute('aC', new THREE.BufferAttribute(aC, 3));
            g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            g.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
            g.setAttribute('aR', new THREE.BufferAttribute(aR, 1));
            const m = new THREE.ShaderMaterial({
                uniforms: { ...U, uTex: { value: flowerTex }, uPx: UPX },
                transparent: false,
                depthWrite: true,
                depthTest: true,
                vertexShader: `attribute float aS; attribute float aR; attribute vec3 aC; varying vec3 vC; uniform float uBloom; uniform float uTime; uniform float uPx; varying float vA; varying float vR; varying float vRot;
      void main(){ float open = smoothstep(aS*.75 + aR*.22, aS*.75 + aR*.22 + .08, uBloom); vA = open; vR = aR; vC = aC;
        vec3 p = position + vec3(sin(uTime*1.3+aR*30.)*.025, 0., cos(uTime*1.1+aR*20.)*.025);
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv;
        float minPx = 2.2 * uPx / 596.;
        gl_PointSize = clamp((.12 + aR*.06) * open * uPx * .55 / -mv.z, minPx * open, 24. * uPx / 596.);
        vRot = aR*6.283 + uTime*.2; }`,
                fragmentShader: `uniform sampler2D uTex; varying float vA; varying float vR; varying float vRot; varying vec3 vC;
      void main(){ if(vA < .15) discard; vec2 c = gl_PointCoord-.5; float s=sin(vRot), co=cos(vRot); c = mat2(co,-s,s,co)*c;
        vec4 t = texture2D(uTex, c+.5); 
        if(t.a * vA < .5) discard;
        vec3 col = t.rgb * vC;
        gl_FragColor = vec4(col, 1.0); }`
            });
            scene.add(new THREE.Points(g, m));
        }

        const petalTex = (() => {
            const c = document.createElement('canvas');
            c.width = 32;
            c.height = 48;
            const x = c.getContext('2d');
            const g = x.createLinearGradient(0, 48, 0, 0);
            g.addColorStop(0, '#d8d8d8');
            g.addColorStop(1, '#ffffff');
            x.fillStyle = g;
            x.beginPath();
            x.moveTo(16, 46);
            x.bezierCurveTo(-4, 30, 2, 4, 12, 2);
            x.lineTo(16, 7);
            x.lineTo(20, 2);
            x.bezierCurveTo(30, 4, 36, 30, 16, 46);
            x.fill();
            const t = new THREE.CanvasTexture(c);
            t.colorSpace = THREE.SRGBColorSpace;
            return t;
        })();

        const NP = 1400, petals = new THREE.InstancedMesh(new THREE.PlaneGeometry(.09, .13), new THREE.MeshBasicMaterial({ map: petalTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, color: 0xffffff }), NP);
        petals.frustumCulled = false;
        scene.add(petals);
        for (let i = 0; i < NP; i++) petals.setColorAt(i, PINKS[(R() * PINKS.length) | 0].clone());
        const PD = [...Array(NP)].map(() => {
            const b = BLOS[(R() * BLOS.length) | 0];
            return { x: b[0], y: b[1], z: b[2], o: R() * 6, sp: .35 + R() * .45, sw: .3 + R() * .5, ph: R() * 6.28, rx: R() * 3, ry: R() * 3 };
        });
        const dummy = new THREE.Object3D();

        const NG = 2600;
        let groundPetals;
        {
            const g = new THREE.BufferGeometry(), p = new Float32Array(NG * 3), a = new Float32Array(NG);
            for (let i = 0; i < NG; i++) {
                const r = Math.sqrt(R()) * 4.8, th = R() * 6.283;
                p[i * 3] = Math.cos(th) * r + .6;
                p[i * 3 + 1] = .03;
                p[i * 3 + 2] = Math.sin(th) * r;
                a[i] = R();
            }
            g.setAttribute('position', new THREE.BufferAttribute(p, 3));
            g.setAttribute('aR', new THREE.BufferAttribute(a, 1));
            groundPetals = new THREE.Points(g, new THREE.ShaderMaterial({
                uniforms: { uT: { value: 0 }, uTex: { value: petalTex }, uPx: UPX },
                transparent: true,
                depthWrite: false,
                vertexShader: `attribute float aR; uniform float uT; uniform float uPx; varying float vA; varying float vK; void main(){ vA = step(aR, uT); vK = fract(aR*37.); vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize = .095*uPx*.55/-mv.z; }`,
                fragmentShader: `uniform sampler2D uTex; varying float vA; varying float vK; void main(){ if(vA<.5) discard; vec4 t=texture2D(uTex, gl_PointCoord); if(t.a<.1) discard; vec3 pk = mix(vec3(.92,.32,.56), vec3(.98,.62,.78), vK); gl_FragColor=vec4(t.rgb*pk, t.a*.9); }`
            }));
            scene.add(groundPetals);
        }

        const rocks = new THREE.Group();
        scene.add(rocks);
        const rockM = new THREE.MeshStandardMaterial({ color: 0x7a7d87, roughness: .9, flatShading: true, transparent: true, opacity: 0 });
        const rockW = new THREE.MeshBasicMaterial({ color: 0x008a2e, wireframe: true, transparent: true, opacity: 0, depthWrite: false });
        for (let i = 0; i < 14; i++) {
            const a = R() * 6.283, r = .45 + R() * 1.4, s = .14 + R() * .3, g = new THREE.DodecahedronGeometry(s, 0);
            g.scale(1, .55 + R() * .3, 1);
            const m = new THREE.Mesh(g, rockM);
            m.position.set(Math.cos(a) * r, s * .25, Math.sin(a) * r);
            m.rotation.set(R() * 3, R() * 3, R() * 3);
            rocks.add(m);
            const w = new THREE.Mesh(g, rockW);
            w.position.copy(m.position);
            w.rotation.copy(m.rotation);
            rocks.add(w);
        }

        const ground = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshStandardMaterial({ color: 0xf5eff2, roughness: 1, transparent: true, opacity: 0 }));
        ground.rotation.x = -Math.PI / 2;
        scene.add(ground);

        const ring = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.04, 96), new THREE.MeshBasicMaterial({ color: 0x008a2e, transparent: true, opacity: 0, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = .02;
        scene.add(ring);

        const NDU = 500;
        let dust;
        {
            const g = new THREE.BufferGeometry(), p = new Float32Array(NDU * 3);
            for (let i = 0; i < NDU; i++) {
                p[i * 3] = (R() - .5) * 24;
                p[i * 3 + 1] = R() * 12;
                p[i * 3 + 2] = (R() - .5) * 24;
            }
            g.setAttribute('position', new THREE.BufferAttribute(p, 3));
            dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf26fa2, size: .038, transparent: true, opacity: .0, depthWrite: false }));
            scene.add(dust);
        }

        addEventListener('resize', () => {
            W = innerWidth;
            H = innerHeight;
            cam.aspect = W / H;
            cam.updateProjectionMatrix();
            renderer.setSize(W, H);
            UPX.value = renderer.getPixelRatio() * H;
        });

        const controls = new OrbitControls(cam, canvas);
        controls.enableDamping = true;
        controls.minDistance = 3;
        controls.maxDistance = 30;
        controls.target.set(0, 2.6, 0);
        let manual = false;
        controls.addEventListener('start', () => manual = true);

        function setTime(t) {
            const gt = Math.min(t, 16);
            U.uTime.value = t;
            const grow_ = ss(.35, 5.0, gt), wood = ss(4.6, 7.8, gt), blo = ss(7.6, 11.6, gt);
            U.uGrow.value = grow_ * 1.02;
            U.uWood.value = wood * 1.02;
            U.uBloom.value = blo * 1.12;
            if (!manual) {
                const th = .5 + gt * .2 + Math.max(0, t - 16) * .06;
                const rad = lerp(10.5, 12.5, ss(0, 8, gt)) - 4.6 * ss(12.6, 16, gt) ** 1.3;
                const hy = lerp(1.2, 3.6, ss(0, 9, gt)) + .2 * ss(12.6, 16, gt);
                const target = V(0, lerp(1.4, 3.0, ss(.5, 6, gt)) + 1.3 * ss(12.6, 16, gt), 0);
                cam.position.set(Math.cos(th) * rad, hy, Math.sin(th) * rad);
                cam.lookAt(target);
                controls.target.copy(target);
            } else controls.update();
            hemi.intensity = lerp(.3, 1.5, wood);
            key.intensity = 2.5 * wood;
            rockW.opacity = ss(0, .6, gt) * (1 - wood) * .95;
            rockM.opacity = wood;
            ground.material.opacity = wood * .92;
            ring.material.opacity = ss(0, .8, gt) * (1 - ss(4, 6, gt)) * .9;
            ring.scale.setScalar(1 + gt * .08);
            dust.material.opacity = ss(8, 10, gt) * .65;
            const pa = ss(10.4, 11.6, t);
            PD.forEach((p, i) => {
                const age = ((t - 10.2) * p.sp + p.o) % 6, fall = Math.max(0, age);
                const y = p.y - fall * 1.0, wx = Math.sin(t * .9 + p.ph) * p.sw + fall * .55, wz = Math.cos(t * .7 + p.ph) * p.sw * .6;
                dummy.position.set(p.x + wx, Math.max(.05, y), p.z + wz);
                dummy.rotation.set(p.rx + t * 2.1 * p.sp, p.ry + t * 1.4, t * 1.7 + p.ph);
                const vis = pa * (y > .05 ? 1 : 0) * (t > 10.2 ? 1 : 0);
                dummy.scale.setScalar(vis);
                dummy.updateMatrix();
                petals.setMatrixAt(i, dummy.matrix);
            });
            petals.instanceMatrix.needsUpdate = true;
            groundPetals.material.uniforms.uT.value = ss(10.8, 16, gt) * .9;
            renderer.render(scene, cam);
        }

        let t = 0, last = performance.now(), paused = false;
        addEventListener('keydown', e => {
            if (e.code === 'Space') {
                paused = !paused;
                e.preventDefault();
            }
            if (e.key === 'r' || e.key === 'R') {
                t = 0;
                manual = false;
            }
        });

        function frame(now) {
            const dt = Math.min(.05, (now - last) / 1000);
            last = now;
            if (!paused) t += dt;
            setTime(t);
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
        window.seek = s => { t = s; };