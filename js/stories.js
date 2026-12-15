/* stories.js
   Photo stories: as the visitor scrolls through the text, the large
   photograph on the left changes to match the paragraph in view. */

const tabBox = document.getElementById("story-tabs");
const stepBox = document.getElementById("story-steps");
const storyImage = document.getElementById("story-image");
const storyCaption = document.getElementById("story-caption");

let stepObserver = null;
let shownPhotoId = "";

function showStoryPhoto(photoId) {
  if (photoId === shownPhotoId) return;
  shownPhotoId = photoId;
  const photo = getPhotoById(photoId);
  if (window.dissolveSwap) {                       // the photograph breaks into tiles and reveals the next one
    dissolveSwap(storyImage, photo.image, photo.altText, () => {
      storyCaption.textContent = `${photo.title}, ${photo.category}`;
    });
    return;
  }
  storyImage.classList.add("swap");               // fade out, swap, fade in
  setTimeout(() => {
    storyImage.src = photo.image;
    storyImage.alt = photo.altText;
    storyCaption.textContent = `${photo.title}, ${photo.category}`;
    storyImage.classList.remove("swap");
  }, 250);
}

function showStory(story) {
  tabBox.querySelectorAll(".filter-btn").forEach(tab => {
    const active = tab.dataset.story === story.id;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-pressed", String(active));
  });

  stepBox.innerHTML = `
    <div class="story-intro">
      <h2>${story.title}</h2>
      <p class="lead">${story.intro}</p>
    </div>` + story.steps.map((step, index) => {
      const photo = getPhotoById(step.photo);
      return `
        <article class="story-step" data-photo="${photo.id}">
          <p class="eyebrow"><span>${String(index + 1).padStart(2, "0")}</span> ${photo.title}</p>
          <p>${step.text}</p>
          <a class="text-link" href="details.html?id=${photo.id}">View photograph</a>
        </article>`;
    }).join("");

  shownPhotoId = "";
  storyImage.classList.remove("swap");
  storyImage.src = getPhotoById(story.steps[0].photo).image;
  storyImage.alt = getPhotoById(story.steps[0].photo).altText;
  storyCaption.textContent = `${getPhotoById(story.steps[0].photo).title}, ${getPhotoById(story.steps[0].photo).category}`;
  shownPhotoId = story.steps[0].photo;

  // A paragraph becomes "active" when it crosses the middle of the screen.
  if (stepObserver) stepObserver.disconnect();
  stepObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      stepBox.querySelectorAll(".story-step").forEach(el => el.classList.toggle("active", el === entry.target));
      showStoryPhoto(entry.target.dataset.photo);
    });
  }, { rootMargin: "-40% 0px -40% 0px" });
  stepBox.querySelectorAll(".story-step").forEach(el => stepObserver.observe(el));
}

tabBox.innerHTML = stories.map(story =>
  `<button class="filter-btn" type="button" data-story="${story.id}" aria-pressed="false">${story.title}</button>`).join("");

tabBox.addEventListener("click", event => {
  const tab = event.target.closest(".filter-btn");
  if (!tab) return;
  showStory(stories.find(story => story.id === tab.dataset.story));
  window.scrollTo({ top: 0, behavior: "smooth" });
});

const requested = new URLSearchParams(window.location.search).get("story");
showStory(stories.find(story => story.id === requested) || stories[0]);
