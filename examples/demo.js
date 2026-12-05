const legacyFramework = new URLSearchParams(window.location.search).get('framework');
const destinations = {
  chemistry: 'https://yangzhexi381-dot.github.io/Chemistry-Framework/#model.daniell',
  story: '../playground/story.html'
};
const destination = legacyFramework === 'story' ? destinations.story : destinations.chemistry;
window.location.replace(new URL(destination, window.location.href));
