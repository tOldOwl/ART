// =========================================================================
// ARTIST UPLOAD PLAYLISTS
// =========================================================================
const ARTIST_PLAYLISTS = [
  { name: 'Chloe Art', id: 'UUtoIqaAuvP6rWCvFOdxKVpA' },
  { name: 'Jooni Art', id: 'UUjkGAyhG0Q6H4_gzdfTMg-g' },
  { name: 'URArt', id: 'UU3hCdJZXe9k52K6FIzUBLeA' }
];

// =========================================================================
// CONFIGURATION
// =========================================================================
const VIDEOS_PER_ARTIST = 10;
const WORKER_URL = "https://art-youtube-proxy.tpaintedowl.workers.dev/";

// =========================================================================
// LOAD ARTIST VIDEOS
// =========================================================================
async function loadLatestVideos() {
  const videoFeed = document.getElementById('youtube-video-container');
  if (!videoFeed) {
    console.error("Artist feed error: #youtube-video-container not found.");
    return;
  }

  videoFeed.innerHTML = '<p class="youtube-feed-message">Loading videos...</p>';
  let allVideos = [];

  try {
    for (const artist of ARTIST_PLAYLISTS) {
      const url = `${WORKER_URL}?playlistId=${encodeURIComponent(artist.id)}&maxResults=${VIDEOS_PER_ARTIST}`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Worker returned HTTP ${response.status} for ${artist.name}`);
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error.message || JSON.stringify(data.error));
      }

      const items = data.items || [];
      for (const item of items) {
        const snippet = item.snippet;
        if (!snippet || !snippet.resourceId) continue;

        allVideos.push({
          artist: artist.name,
          title: snippet.title,
          videoId: snippet.resourceId.videoId,
          publishedAt: snippet.publishedAt,
          thumbnail:
            snippet.thumbnails.maxres?.url ||
            snippet.thumbnails.high?.url ||
            snippet.thumbnails.medium?.url ||
            snippet.thumbnails.default?.url ||
            ""
        });
      }
    }

    // Sort newest first
    allVideos.sort(function (a, b) {
      return new Date(b.publishedAt) - new Date(a.publishedAt);
    });

    console.log('Artist videos loaded:', allVideos.length);

    if (allVideos.length === 0) {
      videoFeed.innerHTML = '<p class="youtube-feed-message">No YouTube videos could be loaded.</p>';
      return;
    }

    videoFeed.innerHTML = '';

    for (const video of allVideos) {
      videoFeed.appendChild(createVideoCard(video, false));
    }

    initializeYouTubeScroll(videoFeed);

  } catch (error) {
    console.error("Failed to load artist videos:", error);
    videoFeed.innerHTML = '<p class="youtube-feed-message">Unable to load YouTube videos. Check the browser console.</p>';
  }
}

// =========================================================================
// LOAD DOCUMENTARY VIDEOS
// =========================================================================
async function loadDocumentaries() {
  const docFeed = document.getElementById("youtube-documentary-container");
  if (!docFeed) {
    console.error("Documentary feed error: #youtube-documentary-container not found.");
    return;
  }

  docFeed.innerHTML = '<p class="youtube-feed-message">Loading documentaries...</p>';
  const query = "painting art documentary";

  try {
    const response = await fetch(WORKER_URL + "?q=" + encodeURIComponent(query));
    if (!response.ok) {
      throw new Error("Worker returned HTTP " + response.status);
    }

    const data = await response.json();
    if (data.error) {
      throw new Error(data.error.message || JSON.stringify(data.error));
    }

    const videos = (data.items || [])
      .filter(video => video.id && video.id.videoId)
      .slice(0, 30)
      .map(video => ({
        artist: video.snippet.channelTitle,
        title: video.snippet.title,
        videoId: video.id.videoId,
        publishedAt: video.snippet.publishedAt,
        thumbnail:
          video.snippet.thumbnails.high?.url ||
          video.snippet.thumbnails.medium?.url ||
          video.snippet.thumbnails.default?.url ||
          ""
      }));

    console.log("Documentary videos loaded:", videos.length);

    if (videos.length === 0) {
      docFeed.innerHTML = '<p class="youtube-feed-message">No documentary videos were found.</p>';
      return;
    }

    docFeed.innerHTML = '';

    for (const video of videos) {
      docFeed.appendChild(createVideoCard(video, true));
    }

    initializeYouTubeScroll(docFeed);

  } catch (error) {
    console.error("Failed to load documentaries:", error);
    docFeed.innerHTML = '<p class="youtube-feed-message">Unable to load documentaries. Check the browser console.</p>';
  }
}

// =========================================================================
// SHARED VIDEO CARD BUILDER
// =========================================================================
function createVideoCard(video, showTitle = false) {
  const card = document.createElement('div');
  card.className = 'youtube-card-item';

  const publishedDate = new Date(video.publishedAt);
  const formattedDate = isNaN(publishedDate)
    ? ''
    : publishedDate.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

  const videoUrl = 'https://www.youtube.com/watch?v=' + encodeURIComponent(video.videoId);
  const cleanTitle = escapeHTML(decodeHTML(video.title));
  const cleanArtist = escapeHTML(decodeHTML(video.artist));

  const titleMarkup = showTitle
    ? `<div class="documentary-title-box"><p class="documentary-title">${cleanTitle}</p></div>`
    : '';

  card.innerHTML = `
    ${titleMarkup}
    <div class="card-thumbnail">
      <a href="${videoUrl}" target="_blank" rel="noopener noreferrer">
        <img src="${video.thumbnail}" alt="${cleanArtist} - ${cleanTitle}" loading="lazy">
      </a>
    </div>
    <div class="card-footer">
      <p class="artist-name">${cleanArtist}</p>
      <p class="video-date">${formattedDate}</p>
    </div>
  `;

  return card;
}

// =========================================================================
// DECODE HTML ENTITIES (E.G. &#39; -> ')
// =========================================================================
function decodeHTML(value) {
  const textarea = document.createElement('textarea');
  textarea.innerHTML = value;
  return textarea.value;
}

// =========================================================================
// SCOPED HORIZONTAL SCROLL BUTTONS
// =========================================================================
function initializeYouTubeScroll(feedContainer) {
  const wrapper = feedContainer.closest('.youtube-feed-wrapper');
  if (!wrapper) return;

  const leftArrow = wrapper.querySelector('.youtube-scroll-left');
  const rightArrow = wrapper.querySelector('.youtube-scroll-right');

  if (leftArrow) {
    leftArrow.onclick = function () {
      feedContainer.scrollBy({ left: -600, behavior: 'smooth' });
    };
  }

  if (rightArrow) {
    rightArrow.onclick = function () {
      feedContainer.scrollBy({ left: 600, behavior: 'smooth' });
    };
  }
}

// =========================================================================
// HTML SAFETY
// =========================================================================
function escapeHTML(value) {
  const div = document.createElement('div');
  div.textContent = value;
  return div.innerHTML;
}

// =========================================================================
// INITIALIZE PAGE
// =========================================================================
function initializePage() {
  if (typeof populateArtSlots === 'function') {
    populateArtSlots();
  }
  loadLatestVideos();
  loadDocumentaries();
}

// =========================================================================
// START
// =========================================================================
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializePage);
} else {
  initializePage();
}
