// The 3D cars on car.html. The .glb files are made from the CAD downloads by tools/car/.
import {
    ACESFilmicToneMapping, Box3, CanvasTexture, DirectionalLight, GLTFLoader, Mesh, MeshBasicMaterial,
    MeshoptDecoder, MOUSE, OrbitControls, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
    RoomEnvironment, Scene, Spherical, SRGBColorSpace, Vector3, WebGLRenderer,
} from './vendor/three.bundle.js';

const stage = document.getElementById('stage');
const status = document.getElementById('status');
const views = document.getElementById('views');
const models = document.getElementById('models');
const CARS = { 2026: 'car/car-2026.glb', 2023: 'car/car-2023.glb', 2022: 'car/car.glb' };
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const FAILED = 'The 3D view could not load. Here is a picture of the car instead.';

// Where the camera sits for each button, as a direction from the middle of the car (the nose points to +z)
const DIRECTIONS = {
    angle: [-1, 0.42, 1.15],
    front: [0, 0.1, 1],
    side: [-1, 0.06, 0],
    rear: [0, 0.22, -1],
    top: [-0.001, 1, 0], // the tiny offset keeps the nose pointing right
    under: [-0.001, -1, 0],
};

try {
    start();
} catch (error) {
    console.error(error);
    status.textContent = FAILED;
}

function start() {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = ACESFilmicToneMapping;

    const canvas = renderer.domElement;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '3D model of a Formula One car. Use the buttons below to change the angle.');

    const scene = new Scene();
    scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.85;

    const key = new DirectionalLight(0xffffff, 1.4);
    key.position.set(-4, 6, 5);
    const rim = new DirectionalLight(0x9fc8e6, 0.4);
    rim.position.set(5, 3, -6);
    const under = new DirectionalLight(0xffffff, 0); // comes on only when looking from below
    under.position.set(-2, -6, 2);
    scene.add(key, rim, under, floorGlow());

    const camera = new PerspectiveCamera(32, 1, 0.1, 100);
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    // move the car about: right or middle button drag with a mouse, two fingers on a touch screen
    controls.mouseButtons.MIDDLE = MOUSE.PAN; // the wheel still zooms
    controls.maxTargetRadius = 2.8;           // so the car can never be dragged out of reach
    controls.minDistance = 3.2;
    controls.maxDistance = 40;

    let points = [];      // corners of the car's surface, used to fit it on screen
    const home = new Vector3(); // the middle of the car
    let view = 'angle';   // the button that is on, or null after the visitor moves the car
    let flight = null;    // a camera move in progress
    let queued = false;
    let ready = false;

    // Draw only when something changed, so an idle page costs nothing
    function draw() {
        if (queued) return;
        queued = true;
        requestAnimationFrame(frame);
    }

    function frame(now) {
        queued = false;
        if (flight) fly(now);
        controls.update(); // fires "change" while the car is still gliding, which draws the next frame
        const below = (controls.target.y - camera.position.y) / camera.position.distanceTo(controls.target);
        under.intensity = 1.6 * Math.min(Math.max(below * 3, 0), 1);
        renderer.render(scene, camera);
    }

    // Where the camera looks (aim) and sits (offset from the aim) so the whole car fits,
    // drawn in the middle of its area, seen from the given direction
    function placeFor(name) {
        const forward = new Vector3(...DIRECTIONS[name]).normalize();
        const right = new Vector3().crossVectors(camera.up, forward).normalize();
        const up = new Vector3().crossVectors(forward, right);
        const tanV = Math.tan(camera.fov * Math.PI / 360);
        const tanH = tanV * camera.aspect;
        const aim = home.clone();
        const from = new Vector3();
        let distance;
        // Near parts look bigger than far parts, so aiming at the car's middle draws it off centre.
        // Fit it, see how far off it is drawn, move the aim by that much, and fit again.
        for (let round = 0; ; round++) {
            distance = controls.minDistance;
            for (const point of points) {
                from.subVectors(point, aim);
                const reach = Math.max(Math.abs(from.dot(right)) / tanH, Math.abs(from.dot(up)) / tanV);
                distance = Math.max(distance, from.dot(forward) + reach);
            }
            distance *= 1.06;
            if (round === 4) break;
            // the outermost point on each side, as [place on screen, distance from the camera]
            let west = [Infinity, 1], east = [-Infinity, 1], south = [Infinity, 1], north = [-Infinity, 1];
            for (const point of points) {
                from.subVectors(point, aim);
                const depth = distance - from.dot(forward);
                const x = from.dot(right) / depth;
                const y = from.dot(up) / depth;
                if (x < west[0]) west = [x, depth];
                if (x > east[0]) east = [x, depth];
                if (y < south[0]) south = [y, depth];
                if (y > north[0]) north = [y, depth];
            }
            aim.addScaledVector(right, (west[0] + east[0]) / (1 / west[1] + 1 / east[1]));
            aim.addScaledVector(up, (south[0] + north[0]) / (1 / south[1] + 1 / north[1]));
        }
        return { aim, offset: forward.multiplyScalar(distance) };
    }

    function goTo(name, animate) {
        view = name;
        // finish any glide still under way, so it cannot drag the new view off centre
        controls.enableDamping = false;
        controls.update();
        controls.enableDamping = true;
        const { aim, offset } = placeFor(name);
        if (!animate || reducedMotion.matches) {
            flight = null;
            controls.target.copy(aim);
            camera.position.copy(aim).add(offset);
        } else {
            const from = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
            const end = new Spherical().setFromVector3(offset);
            // turn the short way round
            const turn = ((end.theta - from.theta) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
            flight = { from, end, turn, start: controls.target.clone(), aim, began: performance.now() };
        }
        draw();
    }

    function fly(now) {
        const t = Math.min(Math.max((now - flight.began) / 600, 0), 1);
        const k = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
        const { from, end, turn, start, aim } = flight;
        const at = new Spherical(
            from.radius + (end.radius - from.radius) * k,
            from.phi + (end.phi - from.phi) * k,
            from.theta + turn * k,
        );
        controls.target.lerpVectors(start, aim, k); // back to the middle if the car was moved
        camera.position.setFromSpherical(at).add(controls.target);
        if (t === 1) flight = null;
        else draw();
    }

    function press(name) {
        for (const button of views.querySelectorAll('button')) {
            button.setAttribute('aria-pressed', String(button.dataset.view === name));
        }
    }

    function resize() {
        const { clientWidth: width, clientHeight: height } = stage;
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        if (ready && view) goTo(view, false);
        else draw();
    }

    controls.addEventListener('change', draw);
    controls.addEventListener('start', () => {
        view = null;
        flight = null;
        press(null);
    });

    // fingers cover more of a small screen than a mouse does, so they turn, zoom and move more gently
    canvas.addEventListener('pointerdown', ({ pointerType }) => {
        const touch = pointerType === 'touch';
        // a swipe right across the car turns it the same amount (144°) on every screen
        controls.rotateSpeed = touch ? 0.4 * canvas.clientHeight / canvas.clientWidth : 1;
        controls.zoomSpeed = touch ? 0.5 : 1;
        controls.panSpeed = touch ? 0.6 : 1;
    }, { capture: true });

    // stop the middle button from starting the browser's auto-scroll
    canvas.addEventListener('mousedown', (event) => { if (event.button === 1) event.preventDefault(); });

    views.addEventListener('click', (event) => {
        const button = event.target.closest('button');
        if (!button) return;
        press(button.dataset.view);
        goTo(button.dataset.view, true);
    });

    canvas.addEventListener('webglcontextlost', () => { status.textContent = FAILED; });

    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const loaded = {};   // cars already downloaded: { '2022': { scene, points, centre } }
    const asked = new URLSearchParams(location.search).get('car'); // car.html?car=2023 opens that one
    let wanted = Object.hasOwn(CARS, asked) ? asked : '2026';
    let shown = null;

    // Turns a downloaded file into what the page needs: the model, its surface points and its middle
    function prepare(gltf) {
        const model = { scene: gltf.scene, points: [], centre: new Box3().setFromObject(gltf.scene).getCenter(new Vector3()) };
        gltf.scene.traverse((part) => {
            if (!part.isMesh) return;
            // the thin black panels lie flat on the paint: let them win, so no paint shows through
            if (part.material.name === 'carbon') {
                Object.assign(part.material, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
            }
            const { position } = part.geometry.attributes;
            for (let i = 0; i < position.count; i += 4) {
                model.points.push(new Vector3().fromBufferAttribute(position, i).applyMatrix4(part.matrixWorld));
            }
        });
        return model;
    }

    function show(name) {
        const model = loaded[name];
        if (shown) scene.remove(shown.scene);
        shown = model;
        scene.add(model.scene);
        points = model.points;
        home.copy(model.centre);
        controls.cursor.copy(home);
        controls.target.copy(home);
        status.textContent = '';
        canvas.setAttribute('aria-label', `3D model of a ${name} Formula One car. Use the buttons below to change the angle.`);
        const angle = view || 'angle';
        press(angle);
        goTo(angle, false);
        stage.dataset.car = name;
    }

    // Shows the wanted car, downloading it the first time
    function choose(name) {
        wanted = name;
        for (const button of models.querySelectorAll('button')) {
            button.setAttribute('aria-pressed', String(button.dataset.car === name));
        }
        document.querySelectorAll('[data-credit]').forEach((line) => { line.hidden = line.dataset.credit !== name; });
        if (ready && loaded[name]) return show(name);
        status.textContent = `Loading the ${name} car…`;
        if (loaded[name] === null) return; // already on its way
        loaded[name] = null;
        loader.load(
            CARS[name],
            (gltf) => {
                loaded[name] = prepare(gltf);
                if (wanted !== name) return; // the visitor has moved on to another car
                if (!ready) first();
                show(name);
            },
            ({ loaded: done, total }) => {
                if (wanted === name && total && done <= total) status.textContent = `Loading the ${name} car… ${Math.round(done / total * 100)}%`;
            },
            (error) => {
                console.error(error);
                delete loaded[name]; // let a second click try again
                if (wanted === name) status.textContent = FAILED;
            },
        );
    }

    // The first car to arrive replaces the picture with the live view
    function first() {
        ready = true;
        stage.append(canvas);
        new ResizeObserver(resize).observe(stage);
        resize();
        // the picture stays until the first frame is on screen
        requestAnimationFrame(() => requestAnimationFrame(() => {
            stage.querySelector('.car-poster').remove();
            views.hidden = false;
            stage.dataset.ready = 'true';
        }));
    }

    models.addEventListener('click', (event) => {
        const button = event.target.closest('button');
        if (button) choose(button.dataset.car);
    });
    models.hidden = false;
    // the picture shown while loading is the 2026 car: swap it if another one was asked for
    const posters = {
        2023: ['car/poster-2023.webp', 'Orange and black 2023 Formula One car seen from the front left'],
        2022: ['car/poster.webp', 'Red and black 2022 Formula One car seen from the front left'],
    };
    if (posters[wanted]) {
        const poster = stage.querySelector('.car-poster');
        [poster.src, poster.alt] = posters[wanted];
    }
    choose(wanted);
}

// A soft pool of light under the car, so it does not float and the black tyres stand out
function floorGlow() {
    const size = 256;
    const picture = document.createElement('canvas');
    picture.width = picture.height = size;
    const pen = picture.getContext('2d');
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent-1').trim();
    const fade = pen.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    fade.addColorStop(0, `${accent}59`);
    fade.addColorStop(0.5, `${accent}1f`);
    fade.addColorStop(1, `${accent}00`);
    pen.fillStyle = fade;
    pen.fillRect(0, 0, size, size);

    const map = new CanvasTexture(picture);
    map.colorSpace = SRGBColorSpace;
    const floor = new Mesh(
        new PlaneGeometry(2.8, 6.4),
        new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.002;
    return floor;
}
