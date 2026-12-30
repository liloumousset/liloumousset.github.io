const moinsAnimations = matchMedia('(prefers-reduced-motion: reduce)').matches;
const telephone = matchMedia('(max-width: 700px)');

// Apparition au scroll
const elements = Array.from(document.querySelectorAll('.arrive:not([data-avec])'));
const compagnons = document.querySelectorAll('[data-avec]');
let places = [];
let dernierScroll = window.scrollY;
let onMonte = false;

function mesurerPlaces() {
  places = elements.map(function (element) {
    let haut = 0;
    let parent = element;
    while (parent) {
      haut += parent.offsetTop;
      parent = parent.offsetParent;
    }
    return { haut: haut, hauteur: element.offsetHeight };
  });
}

function sortiEnHaut(i) {
  const element = elements[i];
  const haut = places[i].haut - window.scrollY;
  const hauteur = places[i].hauteur;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);

  if (telephone.matches) {
    return haut + hauteur < 6 * rem;
  }
  if (element.tagName === 'H2') {
    return haut + hauteur * 1.2 < 0;
  }
  if ('reste' in element.dataset) {
    return haut + hauteur < window.innerHeight * 0.13;
  }
  if (element.classList.contains('bulle')) {
    // les grandes bulles restent plus longtemps
    return hauteur > 20 * rem ? haut + hauteur * 0.4 < 0 : haut - hauteur * 0.1 < 0;
  }
  if (hauteur < 13 * rem) {
    return haut + hauteur / 2 < 13 * rem;
  }
  return haut + hauteur * 0.08 < 0;
}

function afficherElements() {
  const ecart = window.scrollY - dernierScroll;
  if (Math.abs(ecart) > 40) {
    onMonte = ecart < 0;
    dernierScroll = window.scrollY;
  }

  let delaiArrivee = 0;
  let delaiDepart = 0;

  elements.forEach(function (element, i) {
    const infos = element.dataset;
    const limite = infos.limite || (onMonte ? 0.82 : 0.95);
    const visible = element.classList.contains('visible');

    let sorti = sortiEnHaut(i);
    // une image reste tant que son texte est là
    if (sorti && infos.explique) {
      sorti = sortiEnHaut(elements.indexOf(document.querySelector(infos.explique)));
    }

    let dansEcran = places[i].haut < window.scrollY + window.innerHeight * limite && !sorti;
    if (infos.apres && !telephone.matches && !document.querySelector(infos.apres).classList.contains('visible')) {
      dansEcran = false;
    }

    if (dansEcran && !visible) {
      element.style.setProperty('--delai', delaiArrivee + Number(infos.attente || 0) + 's');
      element.classList.add('visible');
      delaiArrivee += 0.2;
    }
    if (!dansEcran && visible && !moinsAnimations) {
      element.style.setProperty('--delai', delaiDepart + 's');
      element.classList.remove('visible');
      delaiDepart += 0.12;
    }
  });

  compagnons.forEach(function (compagnon) {
    const chef = document.querySelector(compagnon.dataset.avec);
    compagnon.style.setProperty('--delai', chef.style.getPropertyValue('--delai') || '0s');
    compagnon.classList.toggle('visible', chef.classList.contains('visible'));
  });
}


// Plantes
const plantes = document.querySelectorAll('.plante');
const surPlante = document.querySelectorAll('[data-sur]');

if (moinsAnimations) {
  plantes.forEach(function (plante) {
    plante.dataset.vitesse = 0;
  });
}

function bougerPlantes() {
  const hauteurEcran = window.innerHeight;
  const finDePage = document.documentElement.scrollHeight - hauteurEcran;

  plantes.forEach(function (plante) {
    const arret = hauteurEcran * (plante.dataset.place || 0.5);
    plante.arrivee = Math.min(plante.offsetTop - arret, finDePage);
    const decalage = Math.max(0, (plante.arrivee - window.scrollY) * plante.dataset.vitesse);
    plante.style.translate = '0 ' + decalage + 'px';
  });

  surPlante.forEach(function (element) {
    const plante = document.querySelector(element.dataset.sur);
    const retard = (element.dataset.retard || 0) * (finDePage - plante.arrivee);
    let decalage = Math.max(0, (plante.arrivee + retard - window.scrollY) * plante.dataset.vitesse);
    if (telephone.matches && element.closest('#contact')) decalage = 0;
    element.style.translate = '0 ' + decalage + 'px';
    element.classList.toggle('visible', decalage < hauteurEcran * 0.06);
  });
}


// Menu
const sections = document.querySelectorAll('section');
const liens = document.querySelectorAll('.menu a');

function changerOnglet() {
  let active = 0;
  sections.forEach(function (section, i) {
    if (section.getBoundingClientRect().top < window.innerHeight / 2) {
      active = i;
    }
  });
  liens.forEach(function (lien, i) {
    lien.classList.toggle('actif', i === active);
  });
}


// Menu sur téléphone
const boutonMenu = document.querySelector('.bouton-menu');

function ouvrirMenu(ouvert) {
  document.body.classList.toggle('menu-ouvert', ouvert);
  boutonMenu.setAttribute('aria-expanded', ouvert);
  boutonMenu.textContent = ouvert ? 'Fermer' : 'Menu';
}

boutonMenu.addEventListener('click', function () {
  ouvrirMenu(!document.body.classList.contains('menu-ouvert'));
});
document.querySelector('.menu').addEventListener('click', function () {
  ouvrirMenu(false);
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') ouvrirMenu(false);
});


// Magazine
const magazine = document.querySelector('.magazine');
const couverture = document.querySelector('.couverture');

function ouvrirMagazine() {
  const position = magazine.getBoundingClientRect().top / window.innerHeight;
  const sortie = (0.8 - position) / 0.2;
  const rangement = (position + 0.05) / 0.25;
  let ouverture = Math.max(0, Math.min(sortie, rangement, 1));

  if (!couverture.classList.contains('visible')) {
    magazine.classList.remove('pret');
  }
  if (!magazine.classList.contains('pret')) {
    ouverture = 0;
  }
  magazine.style.setProperty('--ouverture', ouverture);
}

// les pages sortent seulement quand la couverture a fini d'arriver
function couvertureArrivee() {
  if (couverture.classList.contains('visible')) {
    magazine.classList.add('pret');
    ouvrirMagazine();
  }
}

couverture.addEventListener('transitionend', function (e) {
  if (e.propertyName === 'transform') couvertureArrivee();
});


function auScroll() {
  bougerPlantes();
  changerOnglet();
  afficherElements();
  if (moinsAnimations) couvertureArrivee();
  ouvrirMagazine();
}

mesurerPlaces();
auScroll();
window.addEventListener('scroll', auScroll);

// quand on rafraîchit, Safari replace la page sans prévenir : on vérifie pendant les premières secondes
let positionVue = window.scrollY;
const verification = setInterval(function () {
  if (window.scrollY !== positionVue) {
    positionVue = window.scrollY;
    auScroll();
  }
}, 100);
window.addEventListener('load', function () {
  mesurerPlaces();
  auScroll();
  setTimeout(function () {
    clearInterval(verification);
  }, 5000);
});
window.addEventListener('resize', function () {
  mesurerPlaces();
  auScroll();
});


// Vidéos
const observateur = new IntersectionObserver(function (entrees) {
  entrees.forEach(function (entree) {
    if (entree.isIntersecting && !moinsAnimations) {
      entree.target.play().catch(function () {});
    } else {
      entree.target.pause();
    }
  });
});

document.querySelectorAll('main video').forEach(function (video) {
  observateur.observe(video);
});


// Carrousel
const carrousel = document.querySelector('.carrousel');
const projets = carrousel.querySelectorAll('.projet');
const points = carrousel.querySelector('.points');
const total = projets.length;
let milieu = 1;

projets.forEach(function () {
  points.append(document.createElement('i'));
});

function placer() {
  projets.forEach(function (projet, i) {
    const ecart = (i - milieu + total) % total;
    const point = points.children[i];
    projet.classList.remove('au-milieu', 'a-gauche', 'a-droite', 'cache-gauche');
    projet.tabIndex = 0;

    if (ecart === 0) {
      projet.classList.add('au-milieu');
      point.className = 'point-milieu';
    } else if (ecart === 1) {
      projet.classList.add('a-droite');
      point.className = 'point-cote';
    } else if (ecart === total - 1) {
      projet.classList.add('a-gauche');
      point.className = 'point-cote';
    } else {
      projet.tabIndex = -1;
      point.className = '';
    }
  });
}

function tourner(sens) {
  // on place le prochain projet du bon côté avant de le faire entrer
  if (total > 3) {
    const prochain = projets[(milieu + sens * 2 + total) % total];
    prochain.style.transition = 'none';
    prochain.classList.toggle('cache-gauche', sens === -1);
    prochain.offsetWidth;
    prochain.style.transition = '';
  }
  milieu = (milieu + sens + total) % total;
  placer();
}

carrousel.querySelector('.suivant').addEventListener('click', function () {
  tourner(1);
});
carrousel.querySelector('.precedent').addEventListener('click', function () {
  tourner(-1);
});
carrousel.addEventListener('keydown', function (e) {
  if (e.key === 'ArrowRight') tourner(1);
  if (e.key === 'ArrowLeft') tourner(-1);
});

projets.forEach(function (projet) {
  projet.addEventListener('click', function () {
    if (projet.classList.contains('au-milieu')) agrandir(projet);
    else if (projet.classList.contains('a-droite')) tourner(1);
    else tourner(-1);
  });
});

placer();


// Agrandir une image ou une vidéo
const fenetre = document.querySelector('.grand');
const contenu = document.querySelector('.grand-contenu');

function agrandir(bouton) {
  const copie = bouton.querySelector('img, video').cloneNode(true);
  contenu.replaceChildren(copie);
  fenetre.showModal();

  if (copie.tagName === 'VIDEO') {
    copie.controls = true;
    copie.muted = false;
    copie.play().catch(function () {});
  }
}

document.querySelectorAll('.zoom').forEach(function (bouton) {
  bouton.addEventListener('click', function () {
    agrandir(bouton);
  });
});

fenetre.addEventListener('click', function (e) {
  if (!e.target.closest('.grand-contenu > *')) fenetre.close();
});
fenetre.addEventListener('close', function () {
  contenu.replaceChildren();
});

// Copier le mail
const boutonMail = document.querySelector('.mail button');
const messageMail = document.querySelector('.mail strong');

boutonMail.addEventListener('click', function () {
  navigator.clipboard.writeText(boutonMail.textContent).then(function () {
    messageMail.textContent = 'Adresse copiée !';
    setTimeout(function () {
      messageMail.textContent = 'Écrivez-moi !';
    }, 2000);
  });
});

// À enlever quand le CV sera en ligne
document.querySelectorAll('a[href="#"]').forEach(function (lien) {
  lien.addEventListener('click', function (e) {
    e.preventDefault();
  });
});
