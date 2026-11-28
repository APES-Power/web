import * as THREE from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

const menuButton = document.querySelector('.menu-button');
const navLinks = document.querySelector('.nav-links');

menuButton?.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
});

navLinks?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
  });
});

const revealTargets = document.querySelectorAll('.section-heading, .about-grid, .me-grid, .project-card, .contact-inner');

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  revealTargets.forEach((target) => observer.observe(target));
}

const hardwareSlides = [...document.querySelectorAll('.hardware-slide')];
const hardwareDots = [...document.querySelectorAll('.hardware-dot')];
const hardwarePrev = document.querySelector('.hardware-prev');
const hardwareNext = document.querySelector('.hardware-next');
let hardwareIndex = 0;

function showHardwareSlide(index) {
  if (!hardwareSlides.length) return;
  hardwareIndex = (index + hardwareSlides.length) % hardwareSlides.length;
  hardwareSlides.forEach((slide, i) => slide.classList.toggle('is-active', i === hardwareIndex));
  hardwareDots.forEach((dot, i) => dot.classList.toggle('is-active', i === hardwareIndex));
  const counter = document.querySelector('.hardware-counter');
  if (counter) {
    const pad = (n) => String(n).padStart(2, '0');
    counter.innerHTML = `<b>${pad(hardwareIndex + 1)}</b> / ${pad(hardwareSlides.length)}`;
  }
}

hardwarePrev?.addEventListener('click', () => showHardwareSlide(hardwareIndex - 1));
hardwareNext?.addEventListener('click', () => showHardwareSlide(hardwareIndex + 1));
hardwareDots.forEach((dot, i) => dot.addEventListener('click', () => showHardwareSlide(i)));

const hardwareSlider = document.querySelector('.hardware-slider');
hardwareSlider?.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') showHardwareSlide(hardwareIndex - 1);
  if (event.key === 'ArrowRight') showHardwareSlide(hardwareIndex + 1);
});

// Visor de trabajos académicos: el PDF solo se carga al acercarse a la sección
// (uno de los archivos pesa ~60 MB) y se cambia al pulsar cada trabajo.
const academicItems = [...document.querySelectorAll('.academic-item')];
const academicViewer = document.querySelector('.academic-viewer');
const viewerFrame = academicViewer?.querySelector('.viewer-frame');
const viewerTitle = academicViewer?.querySelector('.viewer-title');
const viewerLinks = academicViewer ? [...academicViewer.querySelectorAll('.viewer-open')] : [];
let viewerActive = false;

// Los navegadores móviles (p. ej. Chrome en Android) no incrustan PDF: se ofrece el enlace.
if (academicViewer && navigator.pdfViewerEnabled === false) {
  academicViewer.classList.add('no-embed');
}

function showAcademicWork(item) {
  if (!item || !academicViewer) return;
  academicItems.forEach((other) => {
    const isActive = other === item;
    other.classList.toggle('is-active', isActive);
    other.setAttribute('aria-selected', String(isActive));
  });
  const pdf = item.dataset.pdf;
  viewerTitle.textContent = item.querySelector('strong')?.textContent ?? 'PDF';
  viewerLinks.forEach((link) => { link.href = pdf; });
  if (viewerActive && !academicViewer.classList.contains('no-embed')) {
    viewerFrame.src = `${pdf}#view=FitH`;
  }
}

academicItems.forEach((item) => item.addEventListener('click', () => {
  viewerActive = true;
  showAcademicWork(item);
}));

if (academicViewer) {
  const activateViewer = () => {
    viewerActive = true;
    showAcademicWork(academicItems.find((item) => item.classList.contains('is-active')) ?? academicItems[0]);
  };
  if ('IntersectionObserver' in window) {
    const viewerObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        activateViewer();
        viewerObserver.disconnect();
      }
    }, { rootMargin: '300px 0px' });
    viewerObserver.observe(academicViewer);
  } else {
    activateViewer();
  }
}

const modelContainers = [...document.querySelectorAll('.hardware-3d')];

function showModelMessage(container, text) {
  let box = container.querySelector('.model-message');
  if (!box) {
    box = document.createElement('p');
    box.className = 'model-message';
    container.appendChild(box);
  }
  box.textContent = text;
}

const gltfLoader = new GLTFLoader();

if (location.protocol === 'file:') {
  console.warn('Los modelos 3D necesitan servirse por HTTP (p. ej. `python3 -m http.server`).');
}

modelContainers.forEach((container) => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#242a30');

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 1000);
  camera.position.set(0, 0, 120);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.7;
  controls.target.set(0, 0, 0);

  scene.add(new THREE.HemisphereLight('#ffffff', '#1b2024', 2.2));
  const keyLight = new THREE.DirectionalLight('#ffffff', 3);
  keyLight.position.set(40, 70, 50);
  scene.add(keyLight);

  showModelMessage(container, 'Cargando modelo 3D…');
  gltfLoader.loadAsync(container.dataset.model, (event) => {
    if (event.total) showModelMessage(container, `Cargando modelo 3D… ${Math.round(event.loaded / event.total * 100)} %`);
  }).then((gltf) => {
    // Se deja el eje Z de KiCad (cara de componentes) mirando a la cámara: la placa se ve de pie, de frente.
    const model = new THREE.Group();
    gltf.scene.rotation.x = 0;
    model.add(gltf.scene);
    model.traverse((object) => {
      if (object.isMesh) object.material.side = THREE.DoubleSide;
    });

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = 65 / Math.max(size.x, size.y, size.z, 0.001);
    model.position.copy(center).multiplyScalar(-scale);
    model.scale.setScalar(scale);
    scene.add(model);

    const fittedSize = size.clone().multiplyScalar(scale);
    const distance = Math.max(fittedSize.x, fittedSize.y, fittedSize.z) * 2.2;

    // Plano de referencia: rejilla de 10 unidades con los ejes en el azul de la marca,
    // justo debajo de la placa. La niebla la difumina hacia el fondo.
    const grid = new THREE.GridHelper(600, 60, '#2878f0', '#3e464f');
    grid.position.y = -fittedSize.y / 2 - 0.05;
    scene.add(grid);
    const cameraDistance = Math.max(90, distance);
    scene.fog = new THREE.Fog('#242a30', cameraDistance * 1.3, cameraDistance * 2.8);

    camera.position.set(0, 35, cameraDistance);
    camera.lookAt(0, 0, 0);
    controls.update();
    container.querySelector('.model-message')?.remove();
  }).catch((error) => {
    console.error('No se pudo cargar el modelo 3D:', container.dataset.model, error);
    showModelMessage(container, location.protocol === 'file:'
      ? 'El modelo 3D no se puede cargar abriendo el archivo directamente. Sirve la web por HTTP (p. ej. python3 -m http.server).'
      : 'No se pudo cargar el modelo 3D.');
  });

  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function animate() {
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  new ResizeObserver(resize).observe(container);
  resize();
  animate();
});
