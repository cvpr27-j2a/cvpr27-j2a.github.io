// Collapse the mobile menu without moving the page underneath it.
const nav = document.getElementById('navbarNav');
const toggle = document.querySelector('.navbar-toggler');

function closeMenu() {
  if (nav.classList.contains('show')) {
    bootstrap.Collapse.getOrCreateInstance(nav, { toggle: false }).hide();
  } else if (nav.classList.contains('collapsing') && toggle.getAttribute('aria-expanded') === 'true') {
    nav.addEventListener('shown.bs.collapse', closeMenu, { once: true });
  }
}

document.querySelectorAll('.navbar a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    toggle.focus();
  }
});

// Match each link to its section, even when the CFP link is last in the menu.
const sections = Array.from(nav.querySelectorAll('a[href^="#"]'), link => ({
  link,
  section: document.querySelector(link.hash)
}));
const contact = nav.querySelector('[href="#contact"]');

function current() {
  const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 5;
  // A tall viewport can fit Important Dates and the entire footer at once.
  // Prefer a requested section if the page ran out of space to scroll to it.
  const target = atEnd && sections.find(({ link, section }) =>
    link.hash === location.hash && section.getBoundingClientRect().top >= 76
  );
  const active = atEnd ? (target?.link || contact) : sections.find(({ section }) => {
    const bounds = section.getBoundingClientRect();
    return bounds.top <= 132 && bounds.bottom > 132;
  })?.link;

  for (const { link } of sections) {
    if (link === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

window.addEventListener('scroll', current, { passive: true });
window.addEventListener('hashchange', current);
window.addEventListener('resize', current);
window.addEventListener('pageshow', current);
document.querySelectorAll('details').forEach(topic => topic.addEventListener('toggle', current));
current();

// Use the same profile dialog for speakers and organizers. Each article owns its bio.
const profile = document.getElementById('profile');
document.querySelectorAll('[data-profile]').forEach(button => {
  button.addEventListener('click', () => {
    const person = document.getElementById('person-' + button.dataset.profile);
    const photo = button.querySelector('img').cloneNode();
    photo.loading = 'eager';
    photo.decoding = 'sync';
    photo.alt = '';
    document.getElementById('profile-photo').replaceChildren(photo);
    document.getElementById('profile-name').textContent = person.querySelector('h3').textContent;
    document.getElementById('profile-affiliation').textContent = person.querySelector('p').textContent;
    document.getElementById('profile-bio').textContent = person.querySelector('.bio').textContent;
    document.getElementById('profile-site').href = person.querySelector('h3 a').href;
    profile.showModal();
    profile.scrollTop = 0;
  });
});

// Close directly so the button also works in previews that disable form submission.
profile.querySelector('.dismiss').addEventListener('click', () => profile.close());

// Native dialog handles Escape and restores focus to the portrait.
profile.addEventListener('click', event => {
  if (event.target !== profile) return;
  const rect = profile.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) {
    profile.close();
  }
});
