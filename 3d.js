// Modèles 3D du site, faits avec la bibliothèque Three.js :
// - un globe avec des câbles sous-marins (page d'accueil)
// - un câble sous-marin ouvert couche par couche (page Les câbles)
{
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const creer = (balise, texte) => { const e = document.createElement(balise); if (texte !== undefined) e.textContent = texte; return e; };

  // ---------- Partie commune : scène, lumière, rotation à la souris ----------
  function preparer(zone, distance, inclinaison, rotation) {
    const rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
    zone.replaceChildren(rendu.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
    scene.add(new THREE.AmbientLight(0xffffff, .55));
    const soleil = new THREE.DirectionalLight(0xffffff, .6);
    soleil.position.set(3, 4, 6);
    scene.add(soleil);
    const objet = new THREE.Group();
    scene.add(objet);

    const vue = { x: inclinaison, y: rotation, butX: null, butY: null, auto: !calme };
    const tourner = (dx, dy) => {
      vue.auto = false; vue.butX = vue.butY = null;
      vue.y += dx; vue.x = Math.max(-1.3, Math.min(1.3, vue.x + dy));
    };
    let prise = null;
    zone.addEventListener('pointerdown', e => { prise = [e.clientX, e.clientY]; zone.setPointerCapture(e.pointerId); });
    zone.addEventListener('pointermove', e => {
      if (!prise) return;
      tourner((e.clientX - prise[0]) * .008, (e.clientY - prise[1]) * .008);
      prise = [e.clientX, e.clientY];
    });
    for (const fin of ['pointerup', 'pointercancel']) zone.addEventListener(fin, () => { prise = null; });
    zone.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] }[e.key];
      if (d) { e.preventDefault(); tourner(...d); }
    });

    const taille = () => {
      const l = zone.clientWidth, h = zone.clientHeight;
      if (!l || !h) return;
      rendu.setSize(l, h);
      camera.aspect = l / h;
      camera.position.z = distance(l / h);
      camera.updateProjectionMatrix();
    };
    new ResizeObserver(taille).observe(zone);
    taille();

    // On ne dessine que si le modèle est visible à l'écran
    let visible = true;
    new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; }).observe(zone);
    const demarrer = aChaqueImage => {
      let avant = performance.now();
      const image = t => {
        requestAnimationFrame(image);
        const dt = Math.min(Math.max(t - avant, 0) / 1000, .1);
        avant = t;
        if (!visible) return;
        if (vue.butY !== null) {
          const k = calme ? 1 : Math.min(dt * 4, 1);
          vue.x += (vue.butX - vue.x) * k;
          vue.y += (vue.butY - vue.y) * k;
        } else if (vue.auto) vue.y += dt * .12;
        objet.rotation.set(vue.x, vue.y, 0);
        aChaqueImage(dt);
        rendu.render(scene, camera);
      };
      requestAnimationFrame(image);
    };
    return { objet, vue, demarrer };
  }

  function essayer(zone, construire) {
    if (!zone) return;
    const secours = () => { zone.replaceChildren(creer('p', 'Le modèle 3D ne peut pas s\'afficher ici (pas de connexion, ou appareil non compatible). Le reste de la page fonctionne normalement.')); zone.classList.add('absent'); };
    if (typeof THREE === 'undefined') return secours();
    try { construire(zone); } catch (e) { console.error(e); secours(); }
  }

  // ---------- Globe ----------
  // Contours très simplifiés des terres : longitude, latitude, longitude, latitude…
  const TERRES = [
    // Amérique du Nord et centrale
    [-168,66,-156,71,-140,70,-125,70,-110,68,-95,69,-88,68,-94,60,-93,58,-82,55,-79,52,-78,58,-77,62,-70,61,-65,59,-61,56,-56,52,-60,50,-66,50,-64,46,-61,46,-66,44,-70,43,-71,41,-74,40,-76,37,-76,35,-81,31,-80,26,-82,28,-84,30,-90,29,-97,28,-98,22,-95,18,-91,19,-90,21,-87,21,-88,16,-83,15,-83,10,-79,9,-77,8,-81,7,-86,11,-92,14,-97,16,-105,20,-109,26,-113,31,-112,27,-110,23,-114,28,-117,33,-121,35,-124,40,-124,47,-130,54,-138,59,-148,60,-155,57,-163,55,-158,59,-165,62],
    // Amérique du Sud
    [-77,8,-72,12,-64,10,-60,8,-52,5,-50,0,-44,-2,-38,-4,-35,-7,-39,-14,-40,-21,-45,-24,-49,-28,-54,-34,-58,-35,-57,-38,-62,-40,-65,-44,-66,-48,-69,-52,-68,-55,-74,-52,-75,-46,-73,-38,-71,-30,-70,-19,-76,-14,-81,-6,-80,0,-78,3],
    // Groenland
    [-73,78,-60,82,-35,83,-20,80,-20,73,-25,70,-40,65,-44,60,-50,62,-54,68,-57,75],
    // Afrique
    [-6,36,3,37,10,37,11,34,20,31,22,33,32,31,35,28,37,21,40,15,43,11,51,12,48,5,41,-2,39,-7,41,-15,35,-20,35,-25,31,-30,26,-34,18,-34,15,-27,12,-18,14,-10,9,-1,9,4,4,6,-4,5,-8,4,-13,9,-17,14,-17,21,-13,28,-9,32],
    [49,-12,50,-16,47,-25,44,-25,44,-17],
    // Europe et Asie
    [-9,37,-9,43,-2,43,-1,46,-5,48,2,51,8,54,8,57,11,56,11,54,20,55,24,59,29,60,22,60,22,63,25,66,18,62,17,58,13,55,10,59,5,59,5,62,14,68,25,71,40,67,44,66,60,69,70,73,80,73,105,78,115,74,140,73,160,70,180,69,180,65,170,60,163,61,163,57,157,51,156,57,162,62,150,59,140,57,135,54,141,52,139,46,131,43,128,40,129,36,126,35,125,39,121,40,118,38,122,37,120,34,122,30,119,25,114,22,108,21,106,18,109,13,107,10,105,9,102,12,100,14,99,10,104,1,101,3,98,9,98,16,94,16,91,22,87,21,80,15,80,11,77,8,73,17,72,21,67,25,57,26,50,30,48,30,51,26,56,26,60,22,55,17,44,13,39,21,35,28,34,31,36,36,30,36,27,38,28,41,36,42,41,42,37,45,39,47,31,46,28,43,26,41,23,40,23,37,21,37,19,42,13,45,16,41,18,40,16,38,14,41,9,44,4,43,0,40,-2,37],
    // Îles : Grande-Bretagne, Irlande, Islande, Japon, Indonésie, Philippines…
    [-5,50,1,51,1,53,-2,56,-3,58,-6,58,-5,55,-3,54,-5,52], [-10,52,-6,52,-6,55,-9,54],
    [-24,65,-14,65,-19,63,-23,64], [130,32,136,34,141,36,142,40,145,43,142,45,140,41,136,36,131,34],
    [95,5,104,-2,106,-6,102,-4], [109,1,117,7,118,1,115,-4,110,-3], [106,-6,114,-7,114,-9,106,-7],
    [119,0,124,1,121,-1,122,-5,119,-5], [131,-1,141,-3,151,-10,144,-8,138,-8], [121,18,122,14,126,8,122,7,120,14],
    [121,25,122,25,121,22], [80,9,82,7,80,6], [-85,22,-74,20,-78,21], [-74,20,-69,19,-74,18],
    // Australie et Nouvelle-Zélande
    [114,-22,122,-18,130,-12,136,-12,136,-16,140,-17,142,-11,146,-19,153,-26,151,-34,147,-38,140,-38,136,-34,130,-32,122,-34,115,-34], [145,-41,148,-41,147,-43],
    [173,-35,178,-38,175,-41,174,-38], [172,-41,174,-42,168,-46,167,-45]
  ];
  // Câbles : tracés simplifiés, de ville en ville (longitude, latitude)
  const CABLES = [
    { nom: 'France → États-Unis', points: [-4,48, -15,48.5, -40,46, -60,41.5, -73,40] },
    { nom: 'France → Singapour', points: [5,43, 9,39, 11,37.5, 18,35, 26,33, 32,31.5, 34,27.5, 38.5,20, 42.5,14, 45,12, 55,12, 70,8, 80,5, 94,6, 99,4, 104,1] },
    { nom: 'Singapour → Japon', points: [104,1, 109,6, 114,16, 120,21, 128,28, 137,33, 140,35] },
    { nom: 'Japon → États-Unis', points: [140,35, 155,41, 180,46, -155,45, -130,38, -119,34] },
    { nom: 'Australie → États-Unis', points: [151,-34, 165,-27, 180,-16, -158,20, -135,30, -119,34] },
    { nom: 'Portugal → Brésil', points: [-9,38, -17,28, -27,14, -32,2, -38,-3.5] },
    { nom: 'Portugal → Afrique du Sud', points: [-9,38, -14,31, -19,20, -18,10, -9,2, 3,1, 7,-10, 12,-25, 18,-34] }
  ];
  const VILLES = [['Marseille', 5, 43], ['New York', -74, 41], ['Singapour', 104, 1], ['Tokyo', 140, 36], ['Los Angeles', -118, 34], ['Sydney', 151, -34], ['Fortaleza', -38, -4], ['Lisbonne', -9, 39], ['Le Cap', 18, -34]];

  const surGlobe = (lon, lat, r) => {
    const phi = (90 - lat) * Math.PI / 180, theta = (lon + 180) * Math.PI / 180;
    return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
  };

  essayer(document.getElementById('globe'), zone => {
    const { objet, vue, demarrer } = preparer(zone, rapport => 3.75 / Math.min(rapport, 1), .45, -1.2);

    // La carte est dessinée sur un canvas, puis enroulée autour de la sphère
    const carte = creer('canvas');
    carte.width = 2048; carte.height = 1024;
    const c = carte.getContext('2d');
    c.fillStyle = '#0a4fd6'; c.fillRect(0, 0, 2048, 1024);
    const X = lon => (lon + 180) / 360 * 2048, Y = lat => (90 - lat) / 180 * 1024;
    c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 2;
    for (let l = -180; l <= 180; l += 30) { c.beginPath(); c.moveTo(X(l), 0); c.lineTo(X(l), 1024); c.stroke(); }
    for (let l = -60; l <= 60; l += 30) { c.beginPath(); c.moveTo(0, Y(l)); c.lineTo(2048, Y(l)); c.stroke(); }
    c.fillStyle = c.strokeStyle = '#7fe0b0'; c.lineWidth = 6; c.lineJoin = 'round';
    for (const t of TERRES) {
      c.beginPath();
      for (let i = 0; i < t.length; i += 2) c.lineTo(X(t[i]), Y(t[i + 1]));
      c.closePath(); c.fill(); c.stroke();
    }
    c.fillStyle = '#f3f5f8'; c.fillRect(0, Y(-72), 2048, 1024);
    const texture = new THREE.CanvasTexture(carte);
    texture.anisotropy = 4;
    objet.add(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.MeshLambertMaterial({ map: texture })));

    const cables = CABLES.map(cable => {
      const reperes = [];
      for (let i = 0; i < cable.points.length; i += 2) reperes.push(surGlobe(cable.points[i], cable.points[i + 1], 1));
      const lisse = new THREE.CatmullRomCurve3(reperes).getPoints(80).map(p => p.setLength(1.012));
      const courbe = new THREE.CatmullRomCurve3(lisse);
      const matiere = new THREE.MeshBasicMaterial({ color: 0xffb400 });
      objet.add(new THREE.Mesh(new THREE.TubeGeometry(courbe, 160, .006, 6), matiere));
      // des « paquets » blancs circulent dans les deux sens
      const paquets = [0, .33, .66].map((depart, i) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(.015, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        objet.add(m);
        return { m, f: depart, sens: i % 2 ? -1 : 1 };
      });
      const km = courbe.getLength() / 1.012 * 6371;
      return { ...cable, courbe, matiere, paquets, km, milieu: courbe.getPoint(.5) };
    });

    for (const [nom, lon, lat] of VILLES) {
      const point = new THREE.Mesh(new THREE.SphereGeometry(.02, 12, 10), new THREE.MeshBasicMaterial({ color: 0xe6261f }));
      point.position.copy(surGlobe(lon, lat, 1.01));
      objet.add(point);
      const e = creer('canvas'); e.width = 320; e.height = 72;
      const t = e.getContext('2d');
      t.font = '700 40px system-ui, sans-serif'; t.textAlign = 'center'; t.textBaseline = 'middle';
      const l = t.measureText(nom).width + 28;
      t.fillStyle = 'rgba(20,23,28,.85)'; t.fillRect(160 - l / 2, 6, l, 60);
      t.fillStyle = '#fff'; t.fillText(nom, 160, 38);
      const etiquette = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(e) }));
      etiquette.scale.set(.36, .081, 1);
      etiquette.position.copy(surGlobe(lon, lat, 1.1));
      objet.add(etiquette);
    }

    // Boutons : choisir un câble
    const infos = document.getElementById('globe-infos'), choix = document.getElementById('globe-choix');
    const boutons = cables.map(cable => {
      const b = creer('button', cable.nom);
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        cables.forEach((x, i) => { x.matiere.color.set(x === cable ? 0xff3b30 : 0xffb400); boutons[i].setAttribute('aria-pressed', x === cable); });
        // on tourne le globe pour amener le milieu du câble face à nous, par le chemin le plus court
        const p = cable.milieu, tour = 2 * Math.PI;
        const y = -Math.atan2(p.x, p.z);
        vue.auto = false;
        vue.butY = y + Math.round((vue.y - y) / tour) * tour;
        vue.butX = Math.asin(p.y / p.length()) * .8;
        const km = Math.round(cable.km / 500) * 500;
        infos.textContent = cable.nom + ' : environ ' + km.toLocaleString('fr-FR') + ' km sur ce tracé simplifié. La lumière le parcourt en ' + Math.round(km / 200) + ' millisecondes environ.';
      });
      choix.append(b);
      return b;
    });

    demarrer(dt => {
      for (const cable of cables) for (const p of cable.paquets) {
        if (!calme) p.f = (p.f + p.sens * dt * 1400 / cable.km + 1) % 1;
        p.m.position.copy(cable.courbe.getPoint(p.f));
      }
    });
  });

  // ---------- Câble sous-marin ouvert ----------
  const COUCHES = [
    { nom: 'Enveloppe extérieure', couleur: 0x3a4048, r: .8, texte: 'Une couche de fibres synthétiques enduites de goudron. Elle protège le câble de l\'eau de mer et des frottements.' },
    { nom: 'Armure en acier', couleur: 0xb4bcc6, r: .7, texte: 'Des fils d\'acier enroulés, surtout près des côtes, pour résister aux ancres et aux filets de pêche. Au large, le câble est plus fin.' },
    { nom: 'Isolant en plastique', couleur: 0xf3f5f8, r: .56, texte: 'Du polyéthylène, un plastique qui isole le câble de l\'eau et de l\'électricité.' },
    { nom: 'Tube de cuivre', couleur: 0xd9783a, r: .4, texte: 'Il transporte du courant électrique pour alimenter les répéteurs, des amplificateurs posés tout le long du câble.' },
    { nom: 'Gel protecteur', couleur: 0x7fe0e8, r: .3, texte: 'Il entoure les fibres et les protège de l\'humidité et des chocs.' },
    { nom: 'Fibres optiques', couleur: 0x0a5cff, r: .05, texte: 'Les données y circulent sous forme de lumière. Chaque fibre est à peu près aussi fine qu\'un cheveu : ici, elles sont agrandies.' }
  ];
  essayer(document.getElementById('cable3d'), zone => {
    const { objet, vue, demarrer } = preparer(zone, rapport => Math.max(6, 10.5 / rapport), .35, -.55);
    vue.auto = false;
    const L = 4.4, G = -L / 2; // longueur totale et extrémité gauche
    const cylindre = (r, matiere, parent) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, r > .2 ? 48 : 12), matiere);
      m.rotation.z = Math.PI / 2; // couché sur l'axe horizontal
      parent.add(m);
      return m;
    };
    const couches = COUCHES.map((couche, i) => {
      const groupe = new THREE.Group();
      objet.add(groupe);
      const matiere = new THREE.MeshPhongMaterial({ color: couche.couleur, shininess: i === 1 || i === 3 ? 90 : 20, transparent: i === 4, opacity: i === 4 ? .55 : 1 });
      const pieces = [];
      if (i === 1) { // armure : une couronne de fils
        for (let k = 0; k < 26; k++) {
          const a = k / 26 * 2 * Math.PI, m = cylindre(.078, matiere, groupe);
          m.position.set(0, Math.cos(a) * .64, Math.sin(a) * .64);
          pieces.push(m);
        }
      } else if (i === 5) { // six fibres
        for (let k = 0; k < 6; k++) {
          const a = k / 6 * 2 * Math.PI, m = cylindre(couche.r, matiere, groupe);
          m.position.set(0, Math.cos(a) * .15, Math.sin(a) * .15);
          pieces.push(m);
        }
      } else pieces.push(cylindre(couche.r, matiere, groupe));
      return { matiere, pieces, longueur: 1 };
    });
    // éclairs de lumière qui courent dans les fibres
    const eclairs = Array.from({ length: 6 }, (_, k) => {
      const a = k / 6 * 2 * Math.PI;
      const m = new THREE.Mesh(new THREE.SphereGeometry(.075, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffe39a }));
      m.position.set(0, Math.cos(a) * .15, Math.sin(a) * .15);
      objet.add(m);
      return { m, f: k / 6 };
    });

    const curseur = document.getElementById('cable-ouvrir');
    const ouvrir = () => {
      const o = curseur.value / 100;
      couches.forEach((couche, i) => {
        // plus la couche est à l'extérieur, plus elle est raccourcie quand on ouvre
        couche.longueur = L * (1 - o * (5 - i) * .165) - (5 - i) * .004;
        couche.pieces.forEach(m => { m.scale.y = couche.longueur; m.position.x = G + couche.longueur / 2; });
      });
    };
    curseur.addEventListener('input', ouvrir);
    ouvrir();

    const infos = document.getElementById('cable-infos');
    const boutons = COUCHES.map((couche, i) => {
      const b = creer('button', couche.nom);
      b.type = 'button';
      b.addEventListener('click', () => choisir(i));
      document.getElementById('cable-choix').append(b);
      return b;
    });
    function choisir(i) {
      couches.forEach((c, j) => { c.matiere.emissive.set(j === i ? 0x7a3b00 : 0x000000); boutons[j].setAttribute('aria-pressed', j === i); });
      infos.replaceChildren(creer('b', COUCHES[i].nom + '. '), COUCHES[i].texte);
      if (Number(curseur.value) < 40) { curseur.value = 100; ouvrir(); }
    }
    choisir(5);

    demarrer(dt => {
      const debut = G + couches[4].longueur, course = G + L - debut;
      eclairs.forEach(e => {
        if (!calme) e.f = (e.f + dt * .5) % 1;
        e.m.position.x = debut + course * e.f;
        e.m.visible = course > .1;
      });
    });
  });
}
