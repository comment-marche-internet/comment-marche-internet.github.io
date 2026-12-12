// Fonctions interactives du site.
// Le même fichier est chargé sur toutes les pages : chaque bloc ne s'active
// que si la page contient l'élément dont il a besoin.
{
  const $ = id => document.getElementById(id);
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const creer = (balise, texte, classe) => {
    const e = document.createElement(balise);
    if (texte !== undefined) e.textContent = texte;
    if (classe) e.className = classe;
    return e;
  };
  // Crée un élément SVG dans un parent
  const svg = (nom, attributs, parent, texte) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', nom);
    for (const k in attributs) e.setAttribute(k, attributs[k]);
    if (texte !== undefined) e.textContent = texte;
    parent.append(e);
    return e;
  };
  const avis = (element, texte, type) => {
    element.textContent = texte;
    element.className = 'avis' + (type ? ' ' + type : '');
  };
  const hasard = n => Math.floor(Math.random() * n);

  // ---------- Mode sombre ----------
  const theme = $('theme');
  if (theme) {
    const racine = document.documentElement;
    let choix = null;
    try { choix = localStorage.getItem('theme'); } catch (e) {}
    if (choix) racine.dataset.theme = choix;
    const sombre = () => racine.dataset.theme === 'dark' ||
      (!racine.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
    const texte = () => { theme.textContent = sombre() ? 'Mode clair' : 'Mode sombre'; };
    texte();
    theme.addEventListener('click', () => {
      racine.dataset.theme = sombre() ? 'light' : 'dark';
      try { localStorage.setItem('theme', racine.dataset.theme); } catch (e) {}
      texte();
    });
  }

  // Sur téléphone, le menu défile : on montre la page active
  const actif = document.querySelector("nav [aria-current]");
  if (actif) actif.parentElement.scrollLeft = actif.offsetLeft - actif.parentElement.offsetLeft - 60;

  // ---------- Rangée de 8 bits cliquables ----------
  const POIDS = [128, 64, 32, 16, 8, 4, 2, 1];
  function rangeeDeBits(auChangement) {
    const boite = creer('div', undefined, 'bits');
    let valeur = 0;
    const boutons = POIDS.map(p => {
      const b = creer('button');
      b.type = 'button';
      b.append(creer('small', p), creer('span', '0'));
      b.setAttribute('aria-label', 'Bit de valeur ' + p);
      b.addEventListener('click', () => { ecrire(valeur ^ p); auChangement(valeur); });
      boite.append(b);
      return b;
    });
    function ecrire(v) {
      valeur = v;
      boutons.forEach((b, i) => {
        const allume = (v & POIDS[i]) !== 0;
        b.lastChild.textContent = allume ? '1' : '0';
        b.setAttribute('aria-pressed', allume);
      });
    }
    ecrire(0);
    return { boite, ecrire, lire: () => valeur };
  }
  // 10 -> "8 + 2"
  const somme = v => POIDS.filter(p => v & p).join(' + ') || '0';

  // ---------- Convertisseur adresse IP <-> binaire ----------
  const ipEntree = $('ip-entree');
  if (ipEntree) {
    const octets = [0, 1, 2, 3].map(() => {
      const bloc = creer('div', undefined, 'octet');
      const rangee = rangeeDeBits(() => {
        ipEntree.value = octets.map(o => o.rangee.lire()).join('.');
        afficher();
      });
      const detail = creer('p');
      bloc.append(rangee.boite, detail);
      $('ip-binaire').append(bloc);
      return { rangee, detail };
    });
    const typeAdresse = ([a, b, c, d]) => {
      if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168))
        return 'C\'est une adresse privée : elle sert à l\'intérieur d\'un réseau local, comme chez toi derrière la box.';
      if (a === 127) return 'C\'est une adresse spéciale : 127.x.x.x désigne ton propre ordinateur.';
      if (a === 255 && b === 255 && c === 255 && d === 255) return 'C\'est l\'adresse de diffusion : elle s\'adresse à tous les appareils du réseau local.';
      if ((a === 192 && b === 0 && c === 2) || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113))
        return 'C\'est une adresse réservée aux exemples dans les cours et les documentations.';
      if (a === 0 || a >= 224 || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127))
        return 'C\'est une adresse réservée à un usage particulier : ce n\'est pas celle d\'un site web.';
      return 'C\'est une adresse publique : elle peut être utilisée directement sur Internet.';
    };
    const afficher = () => {
      const n = octets.map(o => o.rangee.lire());
      octets.forEach((o, i) => o.detail.replaceChildren(creer('b', n[i]), ' = ' + somme(n[i])));
      avis($('ip-avis'), 'Adresse valide : 4 × 8 = 32 bits. ' + typeAdresse(n), 'bon');
    };
    const lire = () => {
      const morceaux = ipEntree.value.trim().split('.');
      if (morceaux.length !== 4 || !morceaux.every(m => /^\d{1,3}$/.test(m) && Number(m) <= 255)) {
        avis($('ip-avis'), 'Ce n\'est pas une adresse IPv4 valide : il faut 4 nombres entre 0 et 255, séparés par des points.', 'faux');
        return;
      }
      morceaux.forEach((m, i) => octets[i].rangee.ecrire(Number(m)));
      afficher();
    };
    ipEntree.addEventListener('input', lire);
    $('ip-hasard').addEventListener('click', () => {
      ipEntree.value = [1 + hasard(223), hasard(256), hasard(256), hasard(256)].join('.');
      lire();
    });
    lire();

    // ---------- Défi binaire ----------
    const rangee = rangeeDeBits(() => avis($('defi-avis'), ''));
    $('defi-bits').append(rangee.boite);
    let cible = 0, serie = 0, gagne = false;
    const nouveau = () => {
      const ancienne = cible;
      do cible = 1 + hasard(255); while (cible === ancienne);
      gagne = false;
      $('defi-cible').textContent = cible;
      rangee.ecrire(0);
      avis($('defi-avis'), '');
    };
    const montrerSerie = () => { $('defi-score').textContent = 'Série de bonnes réponses : ' + serie; };
    $('defi-ok').addEventListener('click', () => {
      const v = rangee.lire();
      if (v === cible) {
        if (!gagne) serie++;
        gagne = true;
        avis($('defi-avis'), 'Bravo ! ' + cible + ' = ' + somme(cible) + '. Clique sur « Autre nombre » pour continuer.', 'bon');
      } else {
        serie = 0;
        avis($('defi-avis'), 'Pas encore : tes bits donnent ' + v + ', c\'est trop ' + (v < cible ? 'petit' : 'grand') + '. Commence par la plus grande valeur qui rentre dans ' + cible + '.', 'faux');
      }
      montrerSerie();
    });
    $('defi-suivant').addEventListener('click', nouveau);
    nouveau();
    montrerSerie();
  }

  // ---------- Simulateur DNS ----------
  const dnsForm = $('dns-form');
  if (dnsForm) {
    const carte = $('dns-carte');
    // position (x, y), titre et sous-titre de chaque machine
    const machines = {
      pc: [115, 200, 'Ton ordinateur', ''], res: [425, 200, 'Résolveur DNS', 'box ou opérateur'],
      racine: [825, 60, 'Serveur racine', 'connaît les .fr, .org…'],
      tld: [825, 200, 'Serveur du .org', 'connaît les noms en .org'],
      site: [825, 340, 'Serveur DNS du site', 'connaît l\'adresse']
    };
    const traits = {}, dessins = {};
    for (const [a, b] of [['pc', 'res'], ['res', 'racine'], ['res', 'tld'], ['res', 'site']])
      traits[a + b] = traits[b + a] = svg('line', { x1: machines[a][0], y1: machines[a][1], x2: machines[b][0], y2: machines[b][1], class: 'lien-reseau' }, carte);
    for (const id in machines) {
      const [x, y, titre, sous] = machines[id];
      const g = svg('g', { class: 'machine' }, carte);
      svg('rect', { x: x - 110, y: y - 38, width: 220, height: 76, rx: 12 }, g);
      dessins[id] = { g,
        titre: svg('text', { x, y: sous ? y - 3 : y + 6, 'text-anchor': 'middle' }, g, titre),
        sous: svg('text', { x, y: y + 21, 'text-anchor': 'middle', class: 'petit' }, g, sous) };
    }
    const message = svg('g', { class: 'paquet', visibility: 'hidden' }, carte);
    svg('rect', { x: -24, y: -18, width: 48, height: 36, rx: 8, fill: '#ffb400' }, message);
    const signe = svg('text', { x: 0, y: 6, 'text-anchor': 'middle' }, message, '?');

    const cache = { noms: new Map(), domaines: new Set(), tlds: new Set() };
    const montrerCache = () => {
      const contenu = [...[...cache.noms].map(([n, ip]) => n + ' → ' + ip), ...[...cache.tlds].map(t => 'serveurs du .' + t), ...[...cache.domaines].map(d => 'serveur de ' + d)];
      $('dns-cache').replaceChildren(...(contenu.length ? contenu.map(c => creer('span', c, 'puce')) : ['vide']));
    };
    const nettoyer = () => {
      const nom = $('dns-nom').value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#:].*$/, '').replace(/\.$/, '');
      return /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(nom) ? nom : null;
    };
    const erreurNom = 'Ce nom n\'a pas la bonne forme. Essaie par exemple fr.wikipedia.org.';
    let recherche = 0; // numéro de la recherche en cours : une nouvelle recherche arrête l'ancienne

    const deplacer = (de, vers, numero) => new Promise(fini => {
      const [x1, y1] = machines[de], [x2, y2] = machines[vers];
      const duree = calme ? 1 : 1100, debut = performance.now();
      const pas = t => {
        if (numero !== recherche) return fini();
        const f = Math.min(Math.max((t - debut) / duree, 0), 1);
        message.setAttribute('transform', 'translate(' + (x1 + (x2 - x1) * f) + ',' + (y1 + (y2 - y1) * f) + ')');
        f < 1 ? requestAnimationFrame(pas) : fini();
      };
      requestAnimationFrame(pas);
    });

    dnsForm.addEventListener('submit', async ev => {
      ev.preventDefault();
      const numero = ++recherche;
      const journal = $('dns-etapes');
      journal.replaceChildren();
      message.setAttribute('visibility', 'hidden');
      for (const k in traits) traits[k].classList.remove('actif');
      for (const k in dessins) dessins[k].g.classList.remove('actif');
      const nom = nettoyer();
      if (!nom) return avis($('dns-avis'), erreurNom, 'faux');
      const parts = nom.split('.'), tld = parts[parts.length - 1], domaine = parts.slice(-2).join('.');
      dessins.tld.titre.textContent = 'Serveur du .' + tld;
      dessins.tld.sous.textContent = 'connaît les noms en .' + tld;
      // adresse fictive calculée à partir du nom (plage 203.0.113.x réservée aux exemples)
      let h = 0; for (const c of nom) h = (h * 31 + c.charCodeAt(0)) % 254;
      const ip = cache.noms.get(nom) || '203.0.113.' + (h + 1);

      // Chaque étape : départ, arrivée, durée fictive en ms, texte, ce qu'on retient
      const etapes = [['pc', 'res', 5, 'Ton ordinateur demande au résolveur : « Quelle est l\'adresse de ' + nom + ' ? »']];
      const enCache = cache.noms.has(nom);
      if (!enCache) {
        if (!cache.domaines.has(domaine)) {
          if (!cache.tlds.has(tld)) etapes.push(
            ['res', 'racine', 10, 'Le résolveur demande au serveur racine.'],
            ['racine', 'res', 10, 'Le serveur racine répond : « Je ne sais pas, mais demande aux serveurs du .' + tld + '. »', () => cache.tlds.add(tld)]);
          etapes.push(
            ['res', 'tld', 15, 'Le résolveur demande au serveur du .' + tld + '.'],
            ['tld', 'res', 15, 'Le serveur du .' + tld + ' répond : « Je ne sais pas, mais demande au serveur de ' + domaine + '. »', () => cache.domaines.add(domaine)]);
        }
        etapes.push(
          ['res', 'site', 20, 'Le résolveur demande au serveur DNS de ' + domaine + '.'],
          ['site', 'res', 20, 'Il répond : « L\'adresse de ' + nom + ' est ' + ip + '. »', () => cache.noms.set(nom, ip)]);
      }
      etapes.push(['res', 'pc', 5, (enCache ? 'Le résolveur a déjà la réponse en mémoire : ' : 'Le résolveur transmet la réponse : ') + ip + '.']);

      let temps = 0;
      message.setAttribute('visibility', 'visible');
      for (const [de, vers, ms, texte, retenir] of etapes) {
        const question = vers !== 'pc' && !(de !== 'pc' && vers === 'res');
        signe.textContent = question ? '?' : '!';
        traits[de + vers].classList.add('actif');
        dessins[de].g.classList.add('actif');
        journal.append(creer('li', texte));
        journal.scrollTop = journal.scrollHeight;
        avis($('dns-avis'), texte);
        await deplacer(de, vers, numero);
        if (numero !== recherche) return;
        await new Promise(r => setTimeout(r, calme ? 0 : 700));
        if (numero !== recherche) return;
        traits[de + vers].classList.remove('actif');
        dessins[de].g.classList.remove('actif');
        temps += ms;
        if (retenir) { retenir(); montrerCache(); }
      }
      dessins.pc.g.classList.add('actif');
      message.setAttribute('visibility', 'hidden');
      avis($('dns-avis'), 'Trouvé en ' + etapes.length + ' étapes (environ ' + temps + ' ms) : ' + nom + ' → ' + ip + '. Ton ordinateur peut maintenant contacter le site.', 'bon');
    });
    $('dns-vider').addEventListener('click', () => {
      cache.noms.clear(); cache.domaines.clear(); cache.tlds.clear();
      montrerCache();
    });
    montrerCache();

    // Vraie recherche DNS, avec le service public de Cloudflare
    $('dns-vrai').addEventListener('click', async () => {
      const sortie = $('dns-reel'), nom = nettoyer();
      if (!nom) return avis(sortie, erreurNom, 'faux');
      avis(sortie, 'Recherche de la vraie adresse…');
      try {
        const reponse = await fetch('https://cloudflare-dns.com/dns-query?type=A&name=' + encodeURIComponent(nom), { headers: { accept: 'application/dns-json' } });
        if (!reponse.ok) throw new Error(reponse.status);
        const donnees = await reponse.json();
        const adresses = (donnees.Answer || []).filter(r => r.type === 1).map(r => r.data);
        if (adresses.length) avis(sortie, 'Vraie réponse du DNS : ' + nom + ' → ' + adresses.join(', ') + '. Elle peut changer selon l\'endroit et le moment.', 'bon');
        else avis(sortie, donnees.Status === 3 ? 'Le DNS répond que ' + nom + ' n\'existe pas.' : 'Le DNS ne donne pas d\'adresse IPv4 pour ' + nom + '.', 'faux');
      } catch (e) {
        avis(sortie, 'Impossible de joindre le service DNS d\'ici (pas de connexion, ou accès bloqué). Essaie la commande nslookup, plus bas sur cette page.', 'faux');
      }
    });
  }

  // ---------- Décodeur d'URL ----------
  const urlEntree = $('url-entree');
  if (urlEntree) {
    const sortie = $('url-parties');
    const decoder = () => {
      sortie.innerHTML = '';
      let u;
      try { u = new URL(urlEntree.value.trim()); } catch (e) {
        const p = document.createElement('p'); p.textContent = 'Cette URL n\'est pas complète. Elle doit commencer par https:// ou http://';
        sortie.append(p); return;
      }
      const parties = [
        ['Protocole', u.protocol + '//', 'rouge'],
        ['Nom de domaine', u.hostname, 'vert'],
        ['Chemin', u.pathname, 'bleu'],
        ['Paramètres', u.search, 'ambre'],
        ['Ancre', u.hash, 'gris']
      ].filter(p => p[1] && p[1] !== '/' || p[0] === 'Chemin');
      parties.forEach(([nom, valeur, couleur]) => {
        const d = document.createElement('div');
        d.className = 'part ' + couleur;
        const c = document.createElement('code'); c.textContent = valeur;
        const s = document.createElement('span'); s.textContent = nom;
        d.append(c, s);
        sortie.append(d);
      });
    };
    urlEntree.addEventListener('input', decoder);
    decoder();
  }

  // ---------- Course câble / satellite ----------
  const latDest = $('lat-dest');
  if (latDest) {
    const villes = [['New York', 5840], ['Montréal', 5520], ['Dakar', 4200], ['Le Caire', 3210], ['Rio de Janeiro', 9160], ['Tokyo', 9710], ['Sydney', 16960]];
    villes.forEach(([ville, km], i) => { const o = creer('option', ville + ' (' + km.toLocaleString('fr-FR') + ' km)'); o.value = i; latDest.append(o); });
    const sat = 2 * 35786 / 300000 * 1000; // en millisecondes : montée + descente
    const RALENTI = 10;
    const lignes = ['Câble (fibre)', 'Satellite'].map((nom, i) => {
      const ligne = creer('div', undefined, 'lat-ligne' + (i ? ' sat' : ''));
      const piste = creer('span', undefined, 'piste'), barre = creer('i'), temps = creer('b');
      piste.append(barre);
      ligne.append(creer('span', nom), piste, temps);
      $('lat-barres').append(ligne);
      return { barre, temps };
    });
    let course = 0;
    const donnees = () => { const [ville, d] = villes[latDest.value]; return [ville, [d / 200000 * 1000, sat]]; };
    const dessiner = ms => donnees()[1].forEach((duree, i) => {
      lignes[i].barre.style.width = Math.min(ms / duree, 1) * 100 + '%';
      lignes[i].temps.textContent = Math.round(Math.min(ms, duree)) + ' ms';
    });
    const conclure = () => {
      const [ville, [fibre]] = donnees();
      dessiner(Infinity);
      avis($('lat-avis'), 'Paris → ' + ville + ' : environ ' + Math.round(fibre) + ' ms par la fibre, contre ' + Math.round(sat) + ' ms par satellite. Un aller-retour (le « ping ») prend donc au moins ' + Math.round(2 * fibre) + ' ms par câble et ' + Math.round(2 * sat) + ' ms par satellite : ici, le câble est environ ' + (sat / fibre).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' fois plus rapide.');
    };
    const remettre = () => { cancelAnimationFrame(course); dessiner(0); avis($('lat-avis'), ''); };
    latDest.addEventListener('change', remettre);
    $('lat-go').addEventListener('click', () => {
      remettre();
      if (calme) return conclure();
      const debut = performance.now();
      const pas = t => {
        const ms = Math.max(t - debut, 0) / RALENTI;
        if (ms >= sat) return conclure();
        dessiner(ms);
        course = requestAnimationFrame(pas);
      };
      course = requestAnimationFrame(pas);
    });
    remettre();
  }

  // ---------- Simulateur de paquets ----------
  const reseau = $('reseau');
  if (reseau) {
    const noeuds = {
      D: [75, 200, 'Départ'], R1: [270, 80], R2: [270, 320], R3: [480, 200],
      R4: [690, 80], R5: [690, 320], A: [885, 200, 'Arrivée']
    };
    const liens = [['D','R1'],['D','R2'],['R1','R2'],['R1','R3'],['R2','R3'],['R1','R4'],['R2','R5'],['R3','R4'],['R3','R5'],['R4','R5'],['R4','A'],['R5','A']];
    const COULEURS = ['#ffb400', '#7fb0ff', '#7fe0b0', '#ff9d98', '#d3b3ff', '#8fe3ee'];
    const panne = new Set();
    const gLiens = svg('g', {}, reseau), gNoeuds = svg('g', {}, reseau), gMobiles = svg('g', {}, reseau);
    const traits = liens.map(([a, b]) => svg('line', { x1: noeuds[a][0], y1: noeuds[a][1], x2: noeuds[b][0], y2: noeuds[b][1], class: 'lien-reseau' }, gLiens));
    const routeurs = {};
    const majPannes = () => {
      for (const id in routeurs) {
        routeurs[id].classList.toggle('panne', panne.has(id));
        routeurs[id].setAttribute('aria-pressed', panne.has(id));
      }
      traits.forEach((t, i) => t.classList.toggle('coupe', liens[i].some(n => panne.has(n))));
    };
    for (const id in noeuds) {
      const [x, y, nom] = noeuds[id];
      if (nom) {
        const g = svg('g', { class: 'machine' }, gNoeuds);
        svg('rect', { x: x - 62, y: y - 30, width: 124, height: 60, rx: 12 }, g);
        svg('text', { x, y: y + 6, 'text-anchor': 'middle' }, g, nom);
        continue;
      }
      const g = routeurs[id] = svg('g', { class: 'routeur', tabindex: 0, role: 'button', 'aria-label': 'Routeur ' + id + ' en panne' }, gNoeuds);
      svg('circle', { cx: x, cy: y, r: 32 }, g);
      svg('text', { x, y: y + 6, 'text-anchor': 'middle' }, g, id);
      const basculer = () => {
        panne.has(id) ? panne.delete(id) : panne.add(id);
        majPannes();
        if (sim) ecrire('Le routeur ' + id + (panne.has(id) ? ' tombe en panne !' : ' est réparé.'));
      };
      g.addEventListener('click', basculer);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); basculer(); } });
    }

    const voisins = id => liens.filter(l => l.includes(id)).map(l => l[0] === id ? l[1] : l[0]).filter(n => !panne.has(n));
    // Nombre de sauts entre chaque nœud et le but (parcours en largeur)
    const distances = but => {
      const d = { [but]: 0 }, file = [but];
      while (file.length) {
        const n = file.shift();
        for (const v of voisins(n)) if (!(v in d)) { d[v] = d[n] + 1; file.push(v); }
      }
      return d;
    };
    // Choix du routeur suivant : on ne s'éloigne jamais du but, et on préfère s'en rapprocher
    const suivant = (ici, but, visites) => {
      const d = distances(but);
      if (!(ici in d)) return null;
      const choix = [];
      for (const v of voisins(ici)) {
        if (v !== but && (v === 'D' || v === 'A')) continue; // on ne traverse pas un ordinateur
        if (d[v] < d[ici]) choix.push(v, v, v);
        else if (d[v] === d[ici] && !visites.has(v)) choix.push(v);
      }
      return choix.length ? choix[hasard(choix.length)] : null;
    };

    let sim = null; // l'envoi en cours
    const ecrire = texte => {
      const j = $('paquets-journal');
      j.append(creer('li', texte));
      j.scrollTop = j.scrollHeight;
    };
    const etat = (p, texte, classe) => { p.etat.textContent = texte; p.fiche.className = 'fiche ' + (classe || ''); };

    // Met un paquet (ou un accusé de réception) sur le réseau
    const lancer = (p, accuse) => {
      const depart = accuse ? 'A' : 'D', but = accuse ? 'D' : 'A';
      const g = svg('g', { class: 'paquet' + (accuse ? ' accuse' : '') }, gMobiles);
      if (accuse) svg('circle', { r: 11 }, g);
      else {
        svg('rect', { x: -19, y: -17, width: 38, height: 34, rx: 6, fill: p.couleur }, g);
        svg('text', { x: 0, y: 6, 'text-anchor': 'middle' }, g, p.n);
      }
      const m = { p, accuse, g, but, ici: depart, f: 0, visites: new Set([depart]), chemin: [], vitesse: (.8 + Math.random() * .5) * (accuse ? 1.6 : 1),
        // pour simuler une perte, le paquet disparaît au 1er ou au 2e routeur
        sautPerte: !accuse && Math.random() < Number($('pq-perte').value) ? 1 + hasard(2) : 0 };
      m.vers = suivant(depart, but, m.visites);
      sim.mobiles.push(m);
      if (!accuse) { p.essais++; etat(p, p.essais > 1 ? 'renvoyé (essai ' + p.essais + ')' : 'en route'); }
      if (!m.vers) perdre(m, 'ne trouve aucun chemin');
      else placer(m);
    };
    const placer = m => {
      const [x1, y1] = noeuds[m.ici], [x2, y2] = noeuds[m.vers];
      m.x = x1 + (x2 - x1) * m.f; m.y = y1 + (y2 - y1) * m.f;
      m.g.setAttribute('transform', 'translate(' + m.x + ',' + m.y + ')');
    };
    const perdre = (m, raison) => {
      m.fini = true;
      const [x, y] = m.vers ? noeuds[m.vers] : noeuds[m.ici];
      m.g.remove();
      const croix = svg('path', { d: 'M-13 -13 L13 13 M13 -13 L-13 13', class: 'perdu-croix', transform: 'translate(' + x + ',' + (y - 48) + ')' }, gMobiles);
      sim.croix.push({ croix, fin: sim.temps + 1.2 });
      if (m.accuse) ecrire('L\'accusé de réception du paquet ' + m.p.n + ' est perdu.');
      else {
        ecrire('Le paquet ' + m.p.n + ' ' + raison + '.');
        if (!m.p.recu) etat(m.p, 'perdu ✕', 'perdu');
      }
      m.p.renvoi = sim.temps + 1.5; // sans accusé de réception, TCP renvoie après un délai
    };
    const arriver = m => {
      const lieu = m.vers;
      if (panne.has(lieu)) return perdre(m, 'est perdu : le routeur ' + lieu + ' est en panne');
      m.visites.add(lieu);
      m.ici = lieu; m.f = 0;
      if (lieu === m.but) {
        m.fini = true;
        m.g.remove();
        if (m.accuse) { m.p.confirme = true; m.p.renvoi = null; etat(m.p, 'reçu ✓', 'recu'); return; }
        if (m.p.recu) ecrire('Le paquet ' + m.p.n + ' arrive en double : l\'arrivée l\'ignore.');
        else {
          m.p.recu = true;
          sim.arrivees.push(m.p.n);
          ecrire('Le paquet ' + m.p.n + ' arrive, en passant par ' + m.chemin.join(' → ') + '.');
        }
        return lancer(m.p, true);
      }
      m.chemin.push(lieu);
      if (m.sautPerte && m.chemin.length === m.sautPerte) return perdre(m, 'est perdu à ' + lieu + ' (routeur surchargé)');
      m.vers = suivant(lieu, m.but, m.visites);
      if (!m.vers) perdre(m, 'est bloqué à ' + lieu + ' : plus aucun chemin');
    };
    const terminer = (texte, type) => {
      cancelAnimationFrame(sim.image);
      ecrire(texte);
      avis($('paquets-avis'), texte, type);
      gMobiles.replaceChildren();
      sim = null;
      $('paquets-envoyer').textContent = 'Envoyer le message';
    };
    const avancer = dt => {
      sim.temps += dt;
      for (const p of sim.paquets) {
        if (p.confirme) continue;
        if (p.renvoi !== null && sim.temps >= p.renvoi) {
          p.renvoi = null;
          if (!('D' in distances('A'))) return terminer('Aucun chemin possible entre le départ et l\'arrivée : trop de routeurs sont en panne. Répare un routeur et recommence.', 'faux');
          if (p.essais) ecrire('Pas d\'accusé de réception pour le paquet ' + p.n + ' : TCP le renvoie.');
          lancer(p, false);
        }
      }
      for (const m of [...sim.mobiles]) {
        if (m.fini) continue;
        m.f += dt * m.vitesse;
        if (m.f >= 1) arriver(m);
        if (!m.fini) placer(m);
      }
      sim.mobiles = sim.mobiles.filter(m => !m.fini);
      sim.croix = sim.croix.filter(c => c.fin > sim.temps || c.croix.remove());
      if (sim.paquets.every(p => p.confirme)) {
        const renvois = sim.paquets.reduce((s, p) => s + p.essais - 1, 0);
        terminer('Message reçu : « ' + sim.paquets.map(p => p.donnees).join('') + ' ». Ordre d\'arrivée des paquets : ' + sim.arrivees.join(', ') + '. TCP les a remis dans le bon ordre' +
          (renvois ? ', après ' + renvois + ' renvoi' + (renvois > 1 ? 's' : '') + '.' : '.'), 'bon');
      }
    };

    $('paquets-envoyer').addEventListener('click', () => {
      if (sim) return terminer('Envoi arrêté.', '');
      const lettres = [...$('pq-message').value], taille = Number($('pq-taille').value);
      if (!lettres.some(l => l.trim())) return avis($('paquets-avis'), 'Écris d\'abord un message.', 'faux');
      $('paquets-journal').replaceChildren();
      $('paquets-liste').replaceChildren();
      gMobiles.replaceChildren();
      const total = Math.ceil(lettres.length / taille);
      sim = { temps: 0, mobiles: [], croix: [], arrivees: [], paquets: [] };
      for (let i = 0; i < total; i++) {
        const p = { n: i + 1, donnees: lettres.slice(i * taille, (i + 1) * taille).join(''), couleur: COULEURS[i % COULEURS.length], essais: 0, renvoi: i * .45, recu: false, confirme: false };
        p.fiche = creer('div', undefined, 'fiche');
        p.fiche.style.setProperty('--c', p.couleur);
        p.etat = creer('span', 'en attente', 'etat');
        for (const [cle, valeur] of [['De', '192.0.2.10'], ['Vers', '203.0.113.80'], ['Paquet', p.n + ' / ' + total]]) {
          const d = creer('div'); d.append(creer('span', cle), creer('span', valeur)); p.fiche.append(d);
        }
        p.fiche.append(creer('span', '« ' + p.donnees + ' »', 'donnees'), p.etat);
        $('paquets-liste').append(p.fiche);
        sim.paquets.push(p);
      }
      ecrire('Le message est découpé en ' + total + ' paquet' + (total > 1 ? 's' : '') + '.');
      avis($('paquets-avis'), 'Envoi en cours : ' + total + ' paquet' + (total > 1 ? 's' : '') + '.');
      $('paquets-envoyer').textContent = 'Arrêter';
      let avant = performance.now();
      const pas = t => {
        // sans animation (préférence du système), on accélère beaucoup ; petits pas pour ne rien sauter
        let dt = Math.min(Math.max(t - avant, 0), 100) / 1000 * Number($('pq-vitesse').value) * (calme ? 30 : 1);
        avant = t;
        while (dt > 0 && sim) { avancer(Math.min(dt, .05)); dt -= .05; }
        if (sim) sim.image = requestAnimationFrame(pas);
      };
      sim.image = requestAnimationFrame(pas);
    });
    $('paquets-reparer').addEventListener('click', () => { panne.clear(); majPannes(); if (sim) ecrire('Tous les routeurs sont réparés.'); });
    majPannes();
  }

  // ---------- Mini-éditeur HTML ----------
  const code = $('html-code');
  if (code) {
    const exemple = '<h1>Ma première page</h1>\n\n<p>Bonjour ! Cette page est écrite en <strong>HTML</strong>.</p>\n\n<p style="color: blue">Ce texte est bleu.</p>\n';
    const defis = [
      ['Change le titre de la page.', d => { const h = d.querySelector('h1'); return h && h.textContent.trim() && h.textContent.trim() !== 'Ma première page'; }],
      ['Ajoute une liste à puces avec <ul> et au moins deux <li>.', d => d.querySelectorAll('ul li').length >= 2],
      ['Ajoute un lien vers un site avec <a href="https://…">.', d => [...d.querySelectorAll('a[href^="http"]')].some(a => a.textContent.trim())],
      ['Écris un texte en rouge.', d => [...d.querySelectorAll('[style]')].some(e => ['red', 'rgb(255, 0, 0)'].includes(e.style.color) && e.textContent.trim())]
    ];
    const lignes = defis.map(([texte]) => { const li = creer('li', texte); $('html-defis').append(li); return li; });
    const afficher = () => {
      // L'iframe « sandbox » affiche la page sans jamais exécuter de script
      $('html-rendu').srcdoc = '<!DOCTYPE html><meta charset="utf-8"><body style="font-family:sans-serif;color:#14171c;background:#fff">' + code.value;
      const doc = new DOMParser().parseFromString(code.value, 'text/html');
      defis.forEach(([, test], i) => lignes[i].classList.toggle('fait', Boolean(test(doc))));
    };
    let attente = 0;
    code.addEventListener('input', () => { clearTimeout(attente); attente = setTimeout(afficher, 250); });
    $('html-reset').addEventListener('click', () => { code.value = exemple; afficher(); });
    code.value = exemple;
    afficher();
  }
}

// ---------- Quiz ----------
if (document.getElementById('quiz-zone'))
{
  const questions = [
    { q: "Quelle est la différence entre Internet et le Web ?", r: ["Ce sont deux mots pour la même chose", "Internet est le réseau, le Web est un service qui l'utilise", "Le Web est le réseau, Internet est un site"], b: 1, e: "Internet est le réseau mondial. Le Web (les pages et les sites) n'est qu'une de ses utilisations, comme les e-mails ou les jeux en ligne." },
    { q: "Par où passent la plupart des données entre les continents ?", r: ["Par des satellites", "Par des câbles sous-marins", "Par des antennes 4G"], b: 1, e: "Plus de 600 câbles sous-marins relient les continents. Les satellites ne transportent qu'une toute petite partie du trafic." },
    { q: "Laquelle de ces adresses est une adresse IPv4 valide ?", r: ["192.168.1.300", "192.168.1.30", "192.168.1"], b: 1, e: "Une adresse IPv4 contient 4 nombres entre 0 et 255. 300 est trop grand, et la troisième n'a que 3 nombres." },
    { q: "À quoi sert le DNS ?", r: ["À trouver l'adresse IP qui correspond à un nom de site", "À accélérer la connexion Wi-Fi", "À stocker les pages web"], b: 0, e: "Le DNS est l'annuaire d'Internet : il traduit un nom comme fr.wikipedia.org en adresse IP." },
    { q: "Pourquoi les données sont-elles découpées en paquets ?", r: ["Pour qu'elles prennent moins de place sur le disque", "Pour pouvoir renvoyer seulement le morceau perdu et utiliser plusieurs chemins", "Parce que les câbles sont trop fins"], b: 1, e: "Si un paquet se perd, on renvoie seulement ce paquet. Et les paquets peuvent passer par des chemins différents." },
    { q: "Quel est le rôle du protocole TCP ?", r: ["Donner une adresse à chaque appareil", "Vérifier que tous les paquets sont arrivés et les remettre dans l'ordre", "Afficher les pages web"], b: 1, e: "IP s'occupe des adresses et de l'acheminement. TCP vérifie que tout est arrivé et redemande les paquets perdus." },
    { q: "Que fait un routeur ?", r: ["Il fabrique les paquets", "Il aiguille les paquets vers le bon réseau", "Il traduit les noms de sites"], b: 1, e: "Le routeur lit l'adresse d'arrivée du paquet et l'envoie vers le routeur suivant." },
    { q: "Qui a inventé le Web, et où ?", r: ["Tim Berners-Lee, au CERN, en 1989", "Bill Gates, chez Microsoft, en 1995", "Les inventeurs d'ARPANET, en 1969"], b: 0, e: "Tim Berners-Lee a inventé le Web au CERN, près de Genève, en 1989." }
  ];
  const zone = document.getElementById('quiz-zone');
  const score = document.getElementById('score');
  const barre = document.getElementById('barre');
  const avancement = document.getElementById('avancement');
  const melanger = liste => liste.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  let points = 0, repondues = 0, tirage = [];

  function maj() {
    barre.style.width = (repondues / questions.length * 100) + '%';
    avancement.textContent = repondues + ' / ' + questions.length + ' questions, ' + points + ' bonne' + (points > 1 ? 's' : '') + ' réponse' + (points > 1 ? 's' : '');
  }

  function afficher() {
    points = 0; repondues = 0; score.textContent = '';
    tirage = melanger(questions).map(x => {
      const ordre = melanger(x.r.map((texte, j) => ({ texte, juste: j === x.b })));
      return { ...x, ordre };
    });
    zone.innerHTML = tirage.map((x, i) =>
      '<div class="question"><p>' + (i + 1) + '. ' + x.q + '</p><div class="choix">' +
      x.ordre.map((rep, j) => '<button type="button" data-q="' + i + '" data-r="' + j + '">' + rep.texte + '</button>').join('') +
      '</div><p class="explication" hidden></p></div>').join('');
    maj();
  }

  zone.addEventListener('click', ev => {
    const bouton = ev.target.closest('button');
    if (!bouton) return;
    const x = tirage[bouton.dataset.q];
    const boutons = bouton.parentElement.querySelectorAll('button');
    boutons.forEach(b => b.disabled = true);
    x.ordre.forEach((rep, j) => { if (rep.juste) boutons[j].classList.add('bon'); });
    const juste = x.ordre[bouton.dataset.r].juste;
    if (juste) points++; else bouton.classList.add('faux');
    const exp = bouton.parentElement.nextElementSibling;
    exp.textContent = (juste ? 'Bravo ! ' : 'Pas tout à fait. ') + x.e;
    exp.hidden = false;
    repondues++;
    maj();
    if (repondues === questions.length) {
      const msg = points === questions.length ? 'Parfait, tu es un expert d\'Internet !'
        : points >= 6 ? 'Très bien, tu as compris l\'essentiel.'
        : points >= 4 ? 'Pas mal ! Relis les pages où tu t\'es trompé.'
        : 'Relis les pages du site, puis recommence le quiz.';
      score.textContent = 'Ton score : ' + points + ' / ' + questions.length + '. ' + msg;
    }
  });

  document.getElementById('recommencer').addEventListener('click', () => { afficher(); window.scrollTo(0, 0); });
  afficher();
}
