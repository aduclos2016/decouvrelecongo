// Menu mobile
const menu = document.getElementById('menu'), mb = document.querySelector('.menu-bouton');
const basculer = o => { menu.classList.toggle('ouvert', o); mb.setAttribute('aria-expanded', o); mb.textContent = o ? 'Fermer' : 'Menu'; };
mb.addEventListener('click', () => basculer(!menu.classList.contains('ouvert')));
menu.addEventListener('click', e => e.target.closest('a') && basculer(false));

// Lire l'histoire d'un geste ou d'une personne
const vue = document.querySelector('.visionneuse');
let groupe = [], courant = 0;
const montrer = i => {
  courant = (i + groupe.length) % groupe.length;
  const li = groupe[courant], src = li.dataset.grand ? li : li.querySelector('[data-grand]'), d = vue.querySelector('img');
  d.src = src.dataset.grand; d.alt = li.querySelector('img').alt;
  vue.querySelector('h3').textContent = src.dataset.titre;
  vue.querySelector('.visionneuse-texte').innerHTML = li.querySelector('.geste-texte').innerHTML;
  vue.querySelector('.visionneuse-bas').scrollTop = 0;
};
['.personne', '.carte-image'].forEach(sel => {
  const liste = [...document.querySelectorAll(sel)];
  liste.forEach((li, i) => li.querySelector('button').addEventListener('click', () => { groupe = liste; montrer(i); vue.showModal(); }));
});
vue.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  'fermer' in b.dataset ? vue.close() : montrer(courant + Number(b.dataset.pas));
});
vue.addEventListener('keydown', e => { if (e.key === 'ArrowRight') montrer(courant + 1); if (e.key === 'ArrowLeft') montrer(courant - 1); });

// Permet aux boutons de réagir au toucher sur iPhone
document.addEventListener('touchstart', () => {}, { passive: true });

// Carte : rien n'est demandé à OpenStreetMap avant un clic
{
  const lieux = [
    { lat: -4.8156, lng: 11.8506, name: "La Côte Sauvage", desc: "La grande plage de Pointe-Noire, face à l'Atlantique. Le lieu de l'épisode 1.", color: '#1F4D3A', cat: 'green' },
    { lat: -4.7404, lng: 11.8742, name: "Tchiali", desc: "Le quartier où j'ai rencontré les sapeurs.", color: '#1F4D3A', cat: 'green' },
    { lat: -4.767, lng: 11.8732, name: "Loandjili", desc: "Le quartier des toumbas, les grillades de rue du soir.", color: '#1F4D3A', cat: 'green' },
    { lat: -4.7939, lng: 11.8727, name: "Le marché du Oui", desc: "Un marché du quartier OCH, filmé pour la série.", color: '#1F4D3A', cat: 'green' },
    { lat: -4.7873, lng: 11.864, name: "Le Cercle Africain", desc: "Musée consacré à l'histoire et à la culture de la région.", color: '#E8A93C', cat: 'gold' },
    { lat: -4.7952, lng: 11.8402, name: "Le Cercle civil", desc: "Un bâtiment historique de la fin des années 1930, près du port.", color: '#C1602D', cat: 'terracotta' },
    { lat: -4.8013, lng: 11.8402, name: "La gare de Pointe-Noire", desc: "La gare du chemin de fer Congo-Océan (CFCO).", color: '#C1602D', cat: 'terracotta' },
  ];
  const zone = document.getElementById('map'), liste = document.getElementById('lieux');
  const boutons = [], points = [];
  let map = null;
  const afficher = () => {
    if (map || typeof L === 'undefined') return;
    zone.replaceChildren();
    map = L.map(zone, { scrollWheelZoom: false });
    map.attributionControl.setPrefix(false);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>', maxZoom: 19 }).addTo(map);
    map.fitBounds(lieux.map(l => [l.lat, l.lng]), { padding: [50, 50] });
    new ResizeObserver(() => map.invalidateSize()).observe(zone);
    lieux.forEach((l, i) => {
      points[i] = L.circleMarker([l.lat, l.lng], { radius: 11, color: '#F7F1E6', weight: 3, fillColor: l.color, fillOpacity: 1 }).addTo(map).bindPopup(`<strong>${l.name}</strong>${l.desc}`)
        .on('popupopen', () => boutons[i].setAttribute('aria-pressed', 'true')).on('popupclose', () => boutons[i].setAttribute('aria-pressed', 'false'));
    });
  };
  lieux.forEach((l, i) => {
    const li = document.createElement('li'), b = boutons[i] = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<i class="pastille" style="--c:${l.color}"></i>${l.name}`;
    b.addEventListener('click', () => { afficher(); if (map) { map.setView([l.lat, l.lng], 14); points[i].openPopup(); } });
    li.append(b); liste.append(li);
  });
  zone.querySelector('button').addEventListener('click', afficher);
}
