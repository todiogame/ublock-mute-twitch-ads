/// mute-twitch-ads.js
(function () {
  //const log = console.log.bind(console);
  const log = () => { };
  log('mute-twitch-ads', this);
  if (window.location.href === 'about:blank') {
    return;
  }
  const AD_BREAK_SELECTOR = '[aria-label="ad" i],' + [
    'ad',
    'annonce',
    'werbung',
    'anuncio',
    'annuncio',
    'hirdetésről',
    'reclame',
    'annonsen',
    'reklamy',
    'anúncio',
    'reclamă',
    'reklame',
    'mainoksesta',
    'quảng',
    'reklam',
    'διαφήμιση',
    'реклама',
    'рекламы',
    'оголошення',
    '광고에',
  ].map(w => `button[aria-label$=" ${w}" i],button[aria-label*=" ${w} " i]`).join(',') + ',' + [
    'โฆษณา',
    '对此广告留下反馈',
    '留下你對此廣告的意見反應',
    'この広告のフィードバックを残す',
  ].map(w => `button[aria-label*="${w}" i]`).join(',');
  let observedVideo = undefined;
  let observedContainer = undefined;
  let wasAdBreak = false;
  let miniVideoSetupTimer = undefined;
  let enlargedMiniVideo = undefined;
  let enlargedMiniVideoContainer = undefined;
  let enlargedMiniVideoStyle = null;
  let enlargedMiniVideoContainerStyle = null;
  let miniVideoResizeObserver = undefined;
  let savedVolume = {
    volume: 0,
    muted: true,
  };
  const observer = new MutationObserver(() => {
    if (!observedVideo) {
      return;
    }
    if (observedVideo && observedContainer) {
      let isAdBreak = !!observedContainer.querySelector(AD_BREAK_SELECTOR);
      if (isAdBreak !== wasAdBreak) {
        log(isAdBreak ? 'ad started' : 'ad ended');
        wasAdBreak = isAdBreak;
        if (isAdBreak) {
          observedVideo.style.opacity = 0;
          copyVolume(observedVideo, savedVolume);
          scheduleMiniVideoSetup(performance.now());
          if (!observedVideo.muted) {
            log('muting ad');
            observedVideo.muted = true;
          }
        } else {
          cancelMiniVideoSetup();
          observedVideo.style.removeProperty('opacity');
          let miniVideo = enlargedMiniVideo || findMiniVideo(observedVideo);
          log('unmuting ad');
          if (miniVideo) {
            log('muting mini video');
            copyVolume(miniVideo, observedVideo);
            miniVideo.muted = true;
          } else {
            copyVolume(savedVolume, observedVideo);
          }
          restoreMiniVideo();
        }
      } else if (isAdBreak) {
        if (enlargedMiniVideo &&
          (!isInDocument(enlargedMiniVideo) || !isPlaying(enlargedMiniVideo))) {
          log('mini video replaced');
          restoreMiniVideo();
        }
        if (!enlargedMiniVideo) {
          scheduleMiniVideoSetup(performance.now());
        } else {
          updateMiniVideoGeometry();
        }
      }
    }
  });
  function scheduleMiniVideoSetup(startTime) {
    if (miniVideoSetupTimer !== undefined) {
      return;
    }
    miniVideoSetupTimer = setTimeout(() => {
      miniVideoSetupTimer = undefined;
      setupMiniVideo(startTime);
    }, 200);
  }
  function cancelMiniVideoSetup() {
    if (miniVideoSetupTimer !== undefined) {
      clearTimeout(miniVideoSetupTimer);
      miniVideoSetupTimer = undefined;
    }
  }
  function setupMiniVideo(startTime) {
    if (!wasAdBreak || !observedVideo) {
      return;
    }
    log('finding mini video');
    let miniVideo = findMiniVideo(observedVideo);
    if (!miniVideo || !isPlaying(miniVideo)) {
      if (performance.now() - startTime < 10000) {
        scheduleMiniVideoSetup(startTime);
      }
      return;
    }
    log('found mini video');
    miniVideo.controls = true;
    copyVolume(savedVolume, miniVideo);
    enlargeMiniVideo(miniVideo);
  }
  function enlargeMiniVideo(miniVideo) {
    if (!miniVideo || !observedVideo || !isInDocument(miniVideo) || !isInDocument(observedVideo)) {
      return;
    }
    let container = getVideoContainer(miniVideo);
    if (!container || !isInDocument(container)) {
      return;
    }
    if (enlargedMiniVideo === miniVideo && enlargedMiniVideoContainer === container) {
      updateMiniVideoGeometry();
      return;
    }
    restoreMiniVideo();
    enlargedMiniVideo = miniVideo;
    enlargedMiniVideoContainer = container;
    enlargedMiniVideoStyle = miniVideo.getAttribute('style');
    enlargedMiniVideoContainerStyle = container.getAttribute('style');
    setStyles(container, {
      position: 'fixed',
      maxWidth: 'none',
      maxHeight: 'none',
      margin: '0',
      transform: 'none',
      zIndex: '2147483646',
      display: 'block',
      visibility: 'visible',
      opacity: '1',
      overflow: 'hidden',
      background: 'black',
      boxSizing: 'border-box',
    });
    setStyles(miniVideo, {
      width: '100%',
      height: '100%',
      maxWidth: 'none',
      maxHeight: 'none',
      objectFit: 'contain',
      display: 'block',
      visibility: 'visible',
      opacity: '1',
    });
    updateMiniVideoGeometry();
    window.addEventListener('resize', updateMiniVideoGeometry);
    if (typeof ResizeObserver !== 'undefined') {
      miniVideoResizeObserver = new ResizeObserver(updateMiniVideoGeometry);
      miniVideoResizeObserver.observe(observedVideo);
      if (observedContainer && observedContainer !== observedVideo) {
        miniVideoResizeObserver.observe(observedContainer);
      }
    }
    log('mini video enlarged');
  }
  function updateMiniVideoGeometry() {
    if (!enlargedMiniVideoContainer || !observedVideo ||
      !isInDocument(enlargedMiniVideoContainer) || !isInDocument(observedVideo)) {
      return;
    }
    let rect;
    try {
      rect = observedVideo.getBoundingClientRect();
    } catch (error) {
      return;
    }
    setStyles(enlargedMiniVideoContainer, {
      top: `${rect.top}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
    });
    let actualRect;
    try {
      actualRect = enlargedMiniVideoContainer.getBoundingClientRect();
    } catch (error) {
      return;
    }
    let scaleX = rect.width && actualRect.width / rect.width;
    let scaleY = rect.height && actualRect.height / rect.height;
    if (Number.isFinite(scaleX) && scaleX > 0 &&
      Number.isFinite(scaleY) && scaleY > 0 &&
      (Math.abs(actualRect.left - rect.left) > 0.5 ||
        Math.abs(actualRect.top - rect.top) > 0.5 ||
        Math.abs(scaleX - 1) > 0.001 || Math.abs(scaleY - 1) > 0.001)) {
      setStyles(enlargedMiniVideoContainer, {
        top: `${rect.top + (rect.top - actualRect.top) / scaleY}px`,
        left: `${rect.left + (rect.left - actualRect.left) / scaleX}px`,
        width: `${rect.width / scaleX}px`,
        height: `${rect.height / scaleY}px`,
      });
    }
    log('mini video geometry updated', rect);
  }
  function restoreMiniVideo() {
    window.removeEventListener('resize', updateMiniVideoGeometry);
    if (miniVideoResizeObserver) {
      miniVideoResizeObserver.disconnect();
      miniVideoResizeObserver = undefined;
    }
    restoreStyle(enlargedMiniVideoContainer, enlargedMiniVideoContainerStyle);
    restoreStyle(enlargedMiniVideo, enlargedMiniVideoStyle);
    if (enlargedMiniVideo || enlargedMiniVideoContainer) {
      log('mini video restored');
    }
    enlargedMiniVideo = undefined;
    enlargedMiniVideoContainer = undefined;
    enlargedMiniVideoStyle = null;
    enlargedMiniVideoContainerStyle = null;
  }
  function setStyles(element, styles) {
    for (let property in styles) {
      let cssProperty = property.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
      element.style.setProperty(cssProperty, styles[property], 'important');
    }
  }
  function restoreStyle(element, style) {
    if (!element) {
      return;
    }
    if (style === null) {
      element.removeAttribute('style');
    } else {
      element.setAttribute('style', style);
    }
  }
  function isInDocument(element) {
    let doc = element && element.ownerDocument;
    return !!(doc && doc.documentElement && doc.documentElement.contains(element));
  }
  function findVideo() {
    log('finding video');
    let video = document.body && document.body.querySelector('video[src^="blob:https://www.twitch.tv/"], video[src^="blob:https://m.twitch.tv/"]');
    if (!video) {
      setTimeout(findVideo, 1000);
      return;
    }
    let container = getVideoContainer(video);
    if (!container || !isInDocument(video) || !isInDocument(container)) {
      setTimeout(findVideo, 1000);
      return;
    }
    log('found', video, container);
    observedVideo = video;
    observedContainer = container;
    observer.observe(container, {
      attributes: false,
      characterData: true,
      childList: true,
      subtree: true,
    });
  }
  function findMiniVideo(video) {
    let doc = video && video.ownerDocument;
    if (doc && doc.body) {
      for (let miniVideo of doc.body.querySelectorAll('video')) {
        if (miniVideo !== video) {
          return miniVideo;
        }
      }
    }
    return undefined;
  }
  function videoRemoved() {
    log('video removed');
    cancelMiniVideoSetup();
    restoreMiniVideo();
    observer.disconnect();
    observedVideo = undefined;
    observedContainer = undefined;
    wasAdBreak = false;
    findVideo();
  }
  function isPlaying(video) {
    return !!(video.currentSrc && video.currentTime > 0 && !video.paused && !video.ended);
  }
  function copyVolume(from, to) {
    to.volume = from.volume;
    to.muted = from.muted;
  }
  function getVideoContainer(video) {
    let container = video;
    if (!video || typeof video.getBoundingClientRect !== 'function') {
      return undefined;
    }
    let videoRect;
    try {
      videoRect = video.getBoundingClientRect();
      while (container.parentElement &&
        rectDiff(videoRect, container.parentElement.getBoundingClientRect()) <= 8) {
        container = container.parentElement;
      }
    } catch (error) {
      return undefined;
    }
    return container;
  }
  function rectDiff(rect1, rect2) {
    return Math.abs(rect1.x - rect2.x) +
      Math.abs(rect1.y - rect2.y) +
      Math.abs(rect1.width - rect2.width) +
      Math.abs(rect1.height - rect2.height);
  }
  findVideo();
  setInterval(() => {
    if (observedVideo && document.body && !document.body.contains(observedVideo)) {
      videoRemoved();
    } else if (wasAdBreak) {
      if (enlargedMiniVideo &&
        (!isInDocument(enlargedMiniVideo) || !isPlaying(enlargedMiniVideo))) {
        log('mini video disappeared');
        restoreMiniVideo();
      }
      if (!enlargedMiniVideo) {
        scheduleMiniVideoSetup(performance.now());
      }
    }
  }, 500);
})();
