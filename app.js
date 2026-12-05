const $ = (id) => document.getElementById(id);
const SUPABASE_FUNCTION_URL = "https://nyflqakexqbsujykjkam.supabase.co/functions/v1/smart-handler";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_zHGmZTaVOdnGiXJuAZmIdw_K0e8BjlS";


let adminAccessToken = null;
async function initializeAdminPanel() {
  $("bootSplash").hidden = true;
  $("siteHeader").hidden = true;
  $("activationGate").hidden = true;
  $("subjectHome").hidden = true;
  $("courseLayout").hidden = true;
  $("adminPanel").hidden = false;
}
$("adminLoginForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = $("adminLoginButton");
  button.disabled = true;
  $("adminMessage").textContent = "چوونەژوورەوە پشکنین دەکرێت...";
  try {
    const response = await fetch("https://nyflqakexqbsujykjkam.supabase.co/auth/v1/token?grant_type=password", {
      method:"POST",
      headers:{"Content-Type":"application/json","apikey":SUPABASE_PUBLISHABLE_KEY},
      body:JSON.stringify({
        email:$("adminEmail").value.trim(),
        password:$("adminPassword").value
      })
    });
    const data = await response.json();
    if (!response.ok || !data.access_token) throw new Error("ئیمەیڵ یان وشەی نهێنی هەڵەیە.");
    adminAccessToken = data.access_token;
    $("adminPassword").value = "";
    $("adminLoginForm").hidden = true;
    $("generateCodeButton").hidden = false;
    $("manualCodeForm").hidden = false;
    $("adminMessage").textContent = "چوونەژوورەوە سەرکەوتوو بوو.";
    $("adminQuestionManager").hidden = false;
    await loadAdminQuestions();
  } catch(error) {
    $("adminMessage").textContent = error.message || "هەڵەیەک ڕوویدا.";
    $("adminMessage").classList.add("error");
  } finally {
    button.disabled = false;
  }
});
$("generateCodeButton").addEventListener("click", async () => {
  const button = $("generateCodeButton");
  button.disabled = true;
  $("adminMessage").classList.remove("error");
  $("adminMessage").textContent = "کۆدی نوێ دروست دەکرێت...";
  try {
    const response = await fetch(SUPABASE_FUNCTION_URL, {
      method:"POST",
      headers:{
        "Content-Type":"application/json",
        "apikey":SUPABASE_PUBLISHABLE_KEY,
        "Authorization":"Bearer " + adminAccessToken
      },
      body:JSON.stringify({action:"create_code"})
    });
    const data = await response.json();
    if (!response.ok || !data.code) throw new Error(data.error || data.message || ("HTTP " + response.status + " — " + JSON.stringify(data)));
    $("adminCodeResult").hidden = false;
    $("adminCodeResult").textContent = data.code;
    $("adminMessage").textContent = "کۆدەکە دروست کرا. تەنها ئەم جارە پیشان دەدرێت؛ لای خۆت بیپارێزە.";
  } catch(error) {
    $("adminMessage").textContent = error.message || "هەڵەیەک ڕوویدا.";
    $("adminMessage").classList.add("error");
  } finally {
    button.disabled = false;
  }
});


$("manualCodeForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = $("createManualCodeButton");
  const code = $("manualActivationCode").value.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,32}$/.test(code)) {
    $("adminMessage").textContent = "کۆد دەبێت ٣ تا ٣٢ پیت یان ژمارە بێت، بێ بۆشایی و نیشانە.";
    $("adminMessage").classList.add("error");
    return;
  }
  button.disabled = true;
  $("adminMessage").classList.remove("error");
  $("adminMessage").textContent = "کۆدی دەستی دروست دەکرێت...";
  try {
    const data = await adminRequest("create_code", {custom_code:code});
    $("adminCodeResult").hidden = false;
    $("adminCodeResult").textContent = data.code;
    $("adminMessage").textContent = "کۆدی دەستی دروست کرا. کۆدەکە تەنها یەک جار پیشان دەدرێت.";
    $("manualCodeForm").reset();
  } catch(error) {
    $("adminMessage").textContent = error.message || "دروستکردنی کۆدی دەستی سەرکەوتوو نەبوو.";
    $("adminMessage").classList.add("error");
  } finally {
    button.disabled = false;
  }
});


let adminQuestionCache = [];
const SUBJECT_NAMES = {
 biology:"زیندەزانی", chemistry:"کیمیا", physics:"فیزیا",
 math:"بیرکاری", kurdish:"کوردی", arabic:"عەرەبی", english:"ئینگلیزی"
};
async function adminRequest(action, values = {}) {
 const response = await fetch(SUPABASE_FUNCTION_URL, {
  method:"POST",
  headers:{
   "Content-Type":"application/json",
   "apikey":SUPABASE_PUBLISHABLE_KEY,
   "Authorization":"Bearer " + adminAccessToken
  },
  body:JSON.stringify({action,...values})
 });
 const data = await response.json().catch(() => ({}));
 if (!response.ok) throw new Error(data.error || "داواکاری بەڕێوەبەر سەرکەوتوو نەبوو.");
 return data;
}
function showAdminQuestionMessage(message, isError = false) {
 const el = $("adminQuestionMessage");
 el.textContent = message;
 el.classList.toggle("error", isError);
}
async function loadAdminQuestions() {
 const list = $("adminQuestionList");
 if (!list) return;
 list.textContent = "پرسیارەکان بار دەکرێن...";
 try {
  const result = await adminRequest("admin_list_questions");
  adminQuestionCache = Array.isArray(result.questions) ? result.questions : [];
  renderAdminQuestions();
 } catch(error) {
  list.textContent = error.message || "نەتوانرا پرسیارەکان بار بکرێن.";
 }
}
function renderAdminQuestions() {
 const list = $("adminQuestionList");
 const subject = $("adminQuestionFilter").value;
 const items = adminQuestionCache.filter(item => subject === "all" || item.subject_id === subject);
 if (!items.length) {
  list.innerHTML = '<div class="question-empty">هێشتا هیچ پرسیارێک زیاد نەکراوە.</div>';
  return;
 }
 list.innerHTML = items.map(item =>
  '<article class="admin-question-item"><div class="admin-question-copy"><strong>' +
  escapeHtml(item.question) + '</strong><small>' + escapeHtml(SUBJECT_NAMES[item.subject_id] || item.subject_name || "") +
  ' · ' + escapeHtml(item.exam_year) + '</small></div><div class="admin-question-actions">' +
  '<button type="button" data-edit-question="' + escapeHtml(item.id) + '">دەستکاری</button>' +
  '<button type="button" class="danger" data-delete-question="' + escapeHtml(item.id) + '">سڕینەوە</button></div></article>'
 ).join("");
 list.querySelectorAll("[data-edit-question]").forEach(button => button.addEventListener("click", () => {
  const item = adminQuestionCache.find(question => question.id === button.dataset.editQuestion);
  if (!item) return;
  $("adminQuestionId").value = item.id;
  $("adminQuestionSubject").value = item.subject_id;
  $("adminQuestionYear").value = item.exam_year;
  $("adminQuestionText").value = item.question;
  $("adminAnswerText").value = item.answer || "";
  const opts = Array.isArray(item.options) ? item.options : [];
  ["A","B","C","D"].forEach((key,i) => $("adminOption"+key).value = opts[i] || "");
  $("adminCorrectOption").value = item.correct_option || "A";
  $("adminQuestionSave").textContent = "پاشەکەوتکردنی گۆڕانکاری";
  $("adminQuestionCancel").hidden = false;
  $("adminQuestionForm").scrollIntoView({behavior:"smooth",block:"center"});
 }));
 list.querySelectorAll("[data-delete-question]").forEach(button => button.addEventListener("click", async () => {
  const item = adminQuestionCache.find(question => question.id === button.dataset.deleteQuestion);
  if (!item || !confirm("دڵنیایت لە سڕینەوەی ئەم پرسیارە؟")) return;
  button.disabled = true;
  try {
   await adminRequest("admin_delete_question", {id:item.id});
   adminQuestionCache = adminQuestionCache.filter(question => question.id !== item.id);
   renderAdminQuestions();
   showAdminQuestionMessage("پرسیارەکە سڕایەوە.");
  } catch(error) {
   button.disabled = false;
   showAdminQuestionMessage(error.message, true);
  }
 }));
}
function resetAdminQuestionForm() {
 $("adminQuestionForm").reset();
 $("adminQuestionId").value = "";
 ["A","B","C","D"].forEach(key => $("adminOption"+key).value = "");
 $("adminCorrectOption").value = "A";
 $("adminQuestionSave").textContent = "زیادکردنی پرسیار";
 $("adminQuestionCancel").hidden = true;
}
$("adminQuestionForm").addEventListener("submit", async event => {
 event.preventDefault();
 const button = $("adminQuestionSave");
 button.disabled = true;
 showAdminQuestionMessage("پرسیارەکە پاشەکەوت دەکرێت...");
 try {
  const values = {
   id:$("adminQuestionId").value.trim() || undefined,
   subject_id:$("adminQuestionSubject").value,
   exam_year:$("adminQuestionYear").value.trim(),
   question:$("adminQuestionText").value.trim(),
   answer:$("adminAnswerText").value.trim(),
   options:["A","B","C","D"].map(key => $("adminOption"+key).value.trim()),
   correct_option:$("adminCorrectOption").value
  };
  await adminRequest("admin_save_question", values);
  resetAdminQuestionForm();
  await loadAdminQuestions();
  showAdminQuestionMessage("پرسیارەکە بە سەرکەوتوویی پاشەکەوت کرا.");
 } catch(error) {
  showAdminQuestionMessage(error.message || "پاشەکەوتکردن سەرکەوتوو نەبوو.", true);
 } finally {
  button.disabled = false;
 }
});
$("adminQuestionCancel").addEventListener("click", resetAdminQuestionForm);
$("adminQuestionFilter").addEventListener("change", renderAdminQuestions);

function getDeviceToken() {
  let token = localStorage.getItem("biology_device_token");
  if (!token) {
    token = crypto.randomUUID();
    localStorage.setItem("biology_device_token", token);
  }
  return token;
}
async function activationRequest(payload) {
  const response = await fetch(SUPABASE_FUNCTION_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": SUPABASE_PUBLISHABLE_KEY
    },
    body: JSON.stringify(payload)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "پەیوەندی بە سێرڤەر سەرکەوتوو نەبوو.");
  return result;
}
function showActivationMessage(message, isError = false) {
  const el = $("activationMessage");
  el.textContent = message;
  el.classList.toggle("error", isError);
}
function renderLastStudyCard() {
 const card = $("lastStudyCard");
 if (!card) return;
 const subjectId = localStorage.getItem("biology_last_studied_subject") || localStorage.getItem("biology_last_subject") || "";
 const lessonId = localStorage.getItem("biology_last_lesson_" + subjectId) || "";
 const subject = SUBJECTS.find(item => item.id === subjectId);
 if (!subject || !lessonId || !filesForSubject(subject).length) { card.hidden = true; return; }
 card.hidden = false;
 $("lastStudySubject").textContent = subject.name;
 $("lastStudyTitle").textContent = localStorage.getItem("biology_last_title") || "کۆتا وانەی خوێندراو";
 $("lastStudyChapter").textContent = localStorage.getItem("biology_last_chapter") || "بەردەوام بە لە شوێنی دواوە";
}
$("resumeLastStudy").addEventListener("click", async () => {
 const subjectId = localStorage.getItem("biology_last_studied_subject") || localStorage.getItem("biology_last_subject") || "";
 const lessonId = localStorage.getItem("biology_last_lesson_" + subjectId) || "";
 const subject = SUBJECTS.find(item => item.id === subjectId);
 if (!subject || !lessonId) return;
 await openSubject(subjectId);
 const lesson = lessons.find(item => String(item.id) === String(lessonId));
 if (lesson) {
  selectLesson(lesson.id);
  $("lessonPlayerCard").scrollIntoView({behavior:"smooth",block:"start"});
 } else showToast("کۆتا وانەکە لەم فایلەدا نەدۆزرایەوە.");
});

async function unlockCourse() {
  $("bootSplash").hidden = true;
  $("siteHeader").hidden = false;
  $("activationGate").hidden = true;
  $("subjectHome").hidden = false;
  $("courseLayout").hidden = true;
  try {
    await readManifest();
    renderSubjects();
    renderLastStudyCard();
  }
  catch(error) {
    $("subjectGrid").innerHTML = '<div class="empty-state">نەتوانرا لیستی وانەکان لە سێرڤەری پارێزراو بخوێندرێتەوە: ' + escapeHtml(error.message) + '</div>';
  }
}
async function initializePublicCourse() {
  // Public access: visitors can open the course without a device activation key.
  await unlockCourse();
}
$("activationForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = $("activationButton");
  const code = $("activationCode").value.trim().toUpperCase();
  button.disabled = true;
  showActivationMessage("کۆدەکە پشکنین دەکرێت...");
  try {
    const result = await activationRequest({
      action:"activate",
      code,
      device_token:getDeviceToken()
    });
    if (!result.activated) throw new Error("کۆدی چالاککردن دروست نییە.");
    showActivationMessage("چالاککردن سەرکەوتوو بوو.");
    await unlockCourse();
  } catch(error) {
    showActivationMessage(error.message || "چالاککردن سەرکەوتوو نەبوو.", true);
  } finally {
    button.disabled = false;
  }
});

let lessons = [];
let manifestFiles = [];
const SUBJECTS = [
 {id:"biology",name:"زیندەزانی",icon:"🧬",aliases:["زیندەزانی","biology","biology-12","bayalogy","lessons","response_body_modified"]},
 {id:"chemistry",name:"کیمیا",icon:"⚗️",aliases:["کیمیا","chemistry"]},
 {id:"physics",name:"فیزیا",icon:"⚛️",aliases:["فیزیا","physics"]},
 {id:"math",name:"بیرکاری",icon:"📐",aliases:["بیرکاری","math","mathematics","birkary"]},
 {id:"kurdish",name:"کوردی",icon:"📚",aliases:["کوردی","kurdish"]},
 {id:"arabic",name:"عەرەبی",icon:"🖋️",aliases:["عەرەبی","arabic"]},
 {id:"english",name:"ئینگلیزی",icon:"🔤",aliases:["ئینگلیزی","english"]}
];

const YOUTUBE_PLAYLISTS = {
 chemistry: [{name:"کیمیا",id:"PLgiFQfU5qnoP8T4BkrzVoN7alNnVdqxTH"}],
 english: [
  {name:"Grammer",id:"PL0JjfIYvwyEu6pTd-kEle48rguD87s64j"},
  {name:"Listen and read",id:"PL0JjfIYvwyEuALhwc0E6rSzLPKYIQYmIR"},
  {name:"Reading",id:"PL0JjfIYvwyEtljovEj48rMrrhDIjrJHnd"},
  {name:"ActivityBook",id:"PL0JjfIYvwyEvhwdK2W5bgs1VKwRDZDAeT"},
  {name:"Episode",id:"PL0JjfIYvwyEu_JybPFdQG9NRaIOfzGG0r"},
  {name:"Sound",id:"PL0JjfIYvwyEtBC32rT_tTw7eUNB_1OfIL"}
 ],
 physics: [{name:"فیزیا",id:"PLl0EZqS7iushFGSAAyBKaxJTqTKRuhRxO"}],
 arabic: [{name:"عەرەبی",id:"PLUQijxRpTiLI"}],
 kurdish: [{name:"کوردی",id:"PLK-uIQO0MsIU"}],
};
let activeYoutubePlaylist = {};
let activeYoutubeVideo = {};
let youtubePlayer = null;
let youtubePlayerFrame = null;
let bunnyPlayer = null;
let currentBunnyStorageKey = null;
const PLAYBACK_PREFIX = "biology_playback_";
function playbackKey(type, id) { return PLAYBACK_PREFIX + type + "_" + String(id || ""); }
function readPlaybackTime(type, id) {
 const value = Number(localStorage.getItem(playbackKey(type,id)) || 0);
 return Number.isFinite(value) && value > 3 ? value : 0;
}
function savePlaybackTime(type, id, seconds) {
 const time = Number(seconds);
 if (!id || !Number.isFinite(time) || time < 0) return;
 localStorage.setItem(playbackKey(type,id), String(Math.floor(time)));
}
function attachBunnyPlayback(frame, videoId) {
 bunnyPlayer = null;
 currentBunnyStorageKey = videoId;
 if (!window.playerjs || !frame) return;
 try {
  const player = new playerjs.Player(frame);
  bunnyPlayer = player;
  player.on("ready", () => {
   player.getCurrentTime(current => {
    const saved = readPlaybackTime("bunny", videoId);
    if (saved > 3 && (!Number.isFinite(Number(current)) || Number(current) < 3)) player.setCurrentTime(saved);
   });
  });
  player.on("timeupdate", data => {
   if (data && Number.isFinite(Number(data.seconds))) savePlaybackTime("bunny", videoId, data.seconds);
  });
  player.on("pause", () => player.getCurrentTime(t => savePlaybackTime("bunny", videoId, t)));
  player.on("ended", () => savePlaybackTime("bunny", videoId, 0));
 } catch(error) { console.warn("Bunny playback restore unavailable:", error); }
}
function saveYoutubePosition() {
 if (!youtubePlayer || typeof youtubePlayer.getCurrentTime !== "function") return;
 try {
  const videoId = youtubePlayer.getVideoData().video_id;
  const time = youtubePlayer.getCurrentTime();
  if (videoId && Number.isFinite(time)) savePlaybackTime("youtube", videoId, time);
 } catch(error) {}
}
function restoreYoutubePosition(player) {
 try {
  const videoId = player.getVideoData().video_id;
  if (!videoId) return;
  const saved = readPlaybackTime("youtube", videoId);
  if (saved > 3) player.seekTo(saved, true);
 } catch(error) {}
}
function attachYoutubePlayer() {
 const frame = $("youtubePlaylistFrame");
 if (!frame || !window.YT || !YT.Player) return;
 if (youtubePlayer && youtubePlayerFrame === frame) return;
 youtubePlayerFrame = frame;
 try {
  youtubePlayer = new YT.Player(frame, {
   events: {
    onReady: event => restoreYoutubePosition(event.target),
    onStateChange: event => {
     if (event.data === YT.PlayerState.PLAYING || event.data === YT.PlayerState.PAUSED || event.data === YT.PlayerState.ENDED) saveYoutubePosition();
     if (event.data === YT.PlayerState.ENDED) {
      try { savePlaybackTime("youtube", event.target.getVideoData().video_id, 0); } catch(error) {}
     }
    }
   }
  });
 } catch(error) { console.warn("YouTube playback restore unavailable:", error); }
}
window.onYouTubeIframeAPIReady = () => attachYoutubePlayer();
const youtubeApiScript = document.createElement("script");
youtubeApiScript.src = "https://www.youtube.com/iframe_api";
youtubeApiScript.async = true;
document.head.appendChild(youtubeApiScript);
setInterval(saveYoutubePosition, 3000);
window.addEventListener("pagehide", () => {
 saveYoutubePosition();
 if (bunnyPlayer && currentBunnyStorageKey) {
  try { bunnyPlayer.getCurrentTime(t => savePlaybackTime("bunny", currentBunnyStorageKey, t)); } catch(error) {}
 }
});
const INVIDIOUS_INSTANCES = [
 "https://inv.nadeko.net",
 "https://invidious.nerdvpn.de",
 "https://yt.chocolatemoo53.com",
 "https://invidious.tiekoetter.com"
];
const PIPED_INSTANCES = [
 "https://pipedapi.kavin.rocks",
 "https://pipedapi.leptons.xyz",
 "https://pipedapi.adminforge.de",
 "https://api.piped.yt",
 "https://pipedapi.privacy.com.de"
];
const youtubePlaylistCache = new Map();
function normalizePipedVideos(items) {
 return (Array.isArray(items) ? items : []).map(video => {
  const match = String(video.url || "").match(/[?&]v=([^&]+)/);
  const videoId = video.videoId || (match ? decodeURIComponent(match[1]) : "");
  if (!videoId) return null;
  return {
   videoId,
   title: video.title || "ڤیدیۆی بێ ناونیشان",
   author: video.uploader || video.uploaderName || "",
   videoThumbnails: video.thumbnail ? [{quality:"medium",url:video.thumbnail}] : []
  };
 }).filter(Boolean);
}
async function fetchYoutubePlaylist(playlistId) {
 if (youtubePlaylistCache.has(playlistId)) return youtubePlaylistCache.get(playlistId);
 // Use the Supabase server proxy only. Browser-side mirror requests are blocked
 // by CORS on many instances and hide the useful server error as "Failed to fetch".
 const payload = await activationRequest({
  action:"get_youtube_playlist",
  playlist_id:playlistId
 });
 if (!payload || !Array.isArray(payload.videos) || !payload.videos.length) {
  throw new Error(payload && payload.error ? payload.error : "سێرڤەر هیچ ڤیدیۆیەکی نەگەڕاندەوە.");
 }
 youtubePlaylistCache.set(playlistId, payload.videos);
 return payload.videos;
}
function renderYoutubeVideoList(videos, playlist) {
 const list = $("youtubeVideoList");
 if (!videos.length) {
  list.innerHTML = '<div class="youtube-list-message">هیچ ڤیدیۆیەک لەم Playlist ـەدا نەدۆزرایەوە.</div>';
  return;
 }
 const selected = activeYoutubeVideo[playlist.id] || videos[0].videoId;
 list.innerHTML = videos.map((video,index) => {
  const thumb = video.videoThumbnails && (video.videoThumbnails.find(x => x.quality === "medium") || video.videoThumbnails[0]);
  const image = thumb && thumb.url ? thumb.url : "https://i.ytimg.com/vi/" + encodeURIComponent(video.videoId) + "/mqdefault.jpg";
  return '<button type="button" class="youtube-video-item ' + (video.videoId === selected ? "active" : "") + '" data-video-id="' + escapeHtml(video.videoId) + '" data-index="' + index + '">' +
   '<span class="youtube-video-thumb"><img loading="lazy" src="' + escapeHtml(image) + '" alt="" referrerpolicy="no-referrer"><i>▶</i></span>' +
   '<span class="youtube-video-copy"><strong>' + escapeHtml(video.title || "ڤیدیۆی بێ ناونیشان") + '</strong><small>' + escapeHtml(video.author || "") + '</small></span>' +
   '<span class="youtube-video-number">' + toDigits(index + 1) + '</span></button>';
 }).join("");
 list.querySelectorAll(".youtube-video-item").forEach(button => button.addEventListener("click", () => {
  const videoId = button.dataset.videoId;
  activeYoutubeVideo[playlist.id] = videoId;
  localStorage.setItem("biology_youtube_video_" + playlist.id, videoId);
  if (youtubePlayer && typeof youtubePlayer.loadVideoById === "function") {
   youtubePlayer.loadVideoById({videoId:videoId, startSeconds:readPlaybackTime("youtube",videoId)});
  } else {
   $("youtubePlaylistFrame").src = "https://www.youtube.com/embed/" + encodeURIComponent(videoId) + "?list=" + encodeURIComponent(playlist.id) + "&autoplay=1&rel=0&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
   setTimeout(attachYoutubePlayer, 500);
  }
  list.querySelectorAll(".youtube-video-item").forEach(item => item.classList.toggle("active", item === button));
 }));
}
async function loadYoutubePlaylistVideos(playlist) {
 const list = $("youtubeVideoList");
 list.innerHTML = '<div class="youtube-list-message">لیستی ڤیدیۆکان بار دەکرێت...</div>';
 try {
  const videos = await fetchYoutubePlaylist(playlist.id);
  renderYoutubeVideoList(videos, playlist);
  const selected = activeYoutubeVideo[playlist.id];
  const chosen = videos.find(video => video.videoId === selected) || videos[0];
  if (chosen) {
   activeYoutubeVideo[playlist.id] = chosen.videoId;
   localStorage.setItem("biology_youtube_video_" + playlist.id, chosen.videoId);
   if (youtubePlayer && typeof youtubePlayer.cueVideoById === "function") {
    youtubePlayer.cueVideoById({videoId:chosen.videoId, startSeconds:readPlaybackTime("youtube",chosen.videoId)});
   } else {
    $("youtubePlaylistFrame").src = "https://www.youtube.com/embed/" + encodeURIComponent(chosen.videoId) + "?list=" + encodeURIComponent(playlist.id) + "&rel=0&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
    setTimeout(attachYoutubePlayer, 500);
   }
  }
 } catch(error) {
  list.innerHTML = '<div class="youtube-list-message error">نەتوانرا لیستی ڤیدیۆکان بار بکرێت. تکایە دووبارە هەوڵ بدەوە. <button type="button" id="youtubeRetryButton">دووبارە هەوڵدانەوە</button><small>' + escapeHtml(error.message || "") + '</small></div>';
  const retry = $("youtubeRetryButton");
  if (retry) retry.addEventListener("click", () => { youtubePlaylistCache.delete(playlist.id); loadYoutubePlaylistVideos(playlist); });
 }
}
function renderYoutubePlaylists(subjectId) {
 const section = $("youtubeSection");
 const tabs = $("youtubePlaylistTabs");
 const frame = $("youtubePlaylistFrame");
 const openLink = $("youtubeOpenLink");
 const content = $("youtubeContent");
 const toggleButton = $("youtubeToggleButton");
 const playlists = YOUTUBE_PLAYLISTS[subjectId] || [];
 section.hidden = playlists.length === 0;
 if (!playlists.length) { tabs.replaceChildren(); frame.removeAttribute("src"); return; }
 content.hidden = true;
 toggleButton.setAttribute("aria-expanded", "false");
 toggleButton.classList.remove("is-open");
 let selected = Math.min(Number(localStorage.getItem("biology_youtube_playlist_" + subjectId) ?? activeYoutubePlaylist[subjectId] ?? 0), playlists.length - 1);
 activeYoutubeVideo[playlists[selected].id] = localStorage.getItem("biology_youtube_video_" + playlists[selected].id) || activeYoutubeVideo[playlists[selected].id];
 const showPlaylist = index => {
  selected = index;
  activeYoutubePlaylist[subjectId] = index;
  localStorage.setItem("biology_youtube_playlist_" + subjectId, String(index));
  const playlist = playlists[index];
  activeYoutubeVideo[playlist.id] = localStorage.getItem("biology_youtube_video_" + playlist.id) || activeYoutubeVideo[playlist.id];
  if (youtubePlayer && typeof youtubePlayer.cuePlaylist === "function") {
   youtubePlayer.cuePlaylist({list:playlist.id});
  } else {
   frame.src = "https://www.youtube.com/embed/videoseries?list=" + encodeURIComponent(playlist.id) + "&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
   setTimeout(attachYoutubePlayer, 500);
  }
  frame.title = "Playlist: " + playlist.name;
  loadYoutubePlaylistVideos(playlist);
  openLink.href = "https://www.youtube.com/playlist?list=" + encodeURIComponent(playlist.id);
  tabs.querySelectorAll("button").forEach((button,i) => {
   button.classList.toggle("active", i === index);
   button.setAttribute("aria-pressed", i === index ? "true" : "false");
  });
 };
 tabs.innerHTML = playlists.map((playlist,index) =>
  '<button type="button" class="youtube-playlist-tab" data-index="' + index + '">' + escapeHtml(playlist.name) + '</button>'
 ).join("");
 tabs.querySelectorAll("button").forEach(button => button.addEventListener("click", () => showPlaylist(Number(button.dataset.index))));
 toggleButton.onclick = () => {
  const opening = content.hidden;
  content.hidden = !opening;
  toggleButton.setAttribute("aria-expanded", opening ? "true" : "false");
  toggleButton.classList.toggle("is-open", opening);
  if (opening) showPlaylist(selected);
  else {
   saveYoutubePosition();
   if (youtubePlayer && typeof youtubePlayer.pauseVideo === "function") youtubePlayer.pauseVideo();
  }
 };
}

let selectedId = null;
let activeChapter = "all";
let searchTerm = "";
let completed = new Set(JSON.parse(localStorage.getItem("biology_done") || "[]"));
let toastTimer;

const toDigits = (n) => String(n).replace(/[0-9]/g, d => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
const getTitle = (x) => x.title || x.chapter || `وانەی ${x.id ?? ""}`;
const getChapter = (x) => x.chapter || x.unit?.name || "بەشەکانی تر";
const getDescription = (x) => {
  const d = x.description;
  return d && d !== "0" ? String(d) : (x.duration ? `ماوە: ${x.duration}` : "ڤیدیۆی فێرکاری");
};
const sorted = (arr) => [...arr].sort((a,b) => (Number(a.sort)||0)-(Number(b.sort)||0));

function showToast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}
function saveDone() { localStorage.setItem("biology_done", JSON.stringify([...completed])); }
function updateProgress() {
  const count = lessons.filter(x => completed.has(String(x.id))).length;
  const percent = lessons.length ? count / lessons.length * 100 : 0;
  $("progressBar").style.width = percent + "%";
  $("progressText").textContent = `${toDigits(count)} لە ${toDigits(lessons.length)} وانە تەواوکراوە`;
  $("totalCount").textContent = toDigits(lessons.length);
  $("doneCount").textContent = toDigits(count);
}
function renderChapters() {
  const counts = new Map();
  lessons.forEach(x => counts.set(getChapter(x), (counts.get(getChapter(x))||0)+1));
  const nav = $("chapterNav");
  nav.innerHTML = `<button class="chapter-link ${activeChapter==="all"?"active":""}" data-chapter="all"><span>هەموو وانەکان</span><small>${toDigits(lessons.length)}</small></button>`;
  for (const [name,count] of counts) nav.innerHTML += `<button class="chapter-link ${activeChapter===name?"active":""}" data-chapter="${escapeHtml(name)}"><span>${escapeHtml(name)}</span><small>${toDigits(count)}</small></button>`;
  nav.querySelectorAll("button").forEach(btn => btn.addEventListener("click", () => {
    activeChapter = btn.dataset.chapter; $("chapterFilter").value = activeChapter; renderChapters(); renderLessons();
  }));
  const filter = $("chapterFilter");
  const previous = filter.value;
  filter.innerHTML = `<option value="all">هەموو بەشەکان</option>` + [...counts.keys()].map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
  filter.value = [...counts.keys()].includes(previous) ? previous : activeChapter;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function filteredLessons() {
  return sorted(lessons).filter(x => {
    const chapterOk = activeChapter === "all" || getChapter(x) === activeChapter;
    const haystack = `${getTitle(x)} ${getChapter(x)} ${x.description||""} ${x.id||""}`.toLocaleLowerCase();
    return chapterOk && haystack.includes(searchTerm);
  });
}
function renderLessons() {
  const list = $("lessonList"), items = filteredLessons();
  $("emptyState").hidden = items.length !== 0;
  list.innerHTML = items.map((x,i) => {
    const id = String(x.id);
    const done = completed.has(id);
    return `<div class="lesson-row">
      <button class="lesson-item ${String(selectedId)===id?"selected":""}" data-id="${escapeHtml(id)}">
        <span class="lesson-number">${toDigits(i+1)}</span>
        <span class="lesson-copy"><strong>${escapeHtml(getTitle(x))}</strong><small>${escapeHtml(getChapter(x))} · ${escapeHtml(getDescription(x))}</small></span>
        ${done?'<span class="lesson-done" title="تەواو کراوە">✓</span>':'<span class="lesson-play">▶</span>'}
      </button>
      ${done && makeBunnyEmbed(x.link) ? `<button class="lesson-copy-btn" type="button" data-copy-id="${escapeHtml(id)}" title="کۆپیکردنی لینکی ڤیدیۆ">⧉ کۆپی لینک</button>` : ""}
    </div>`;
  }).join("");
  list.querySelectorAll(".lesson-item").forEach(btn => btn.addEventListener("click", () => selectLesson(btn.dataset.id)));
  list.querySelectorAll(".lesson-copy-btn").forEach(btn => btn.addEventListener("click", event => {
    event.stopPropagation();
    copyLessonVideoLink(btn.dataset.copyId);
  }));
}
function selectLesson(id) {
  const lesson = lessons.find(x => String(x.id) === String(id));
  if (!lesson) return;
  selectedId = lesson.id;
  const currentSubjectId = localStorage.getItem("biology_last_subject") || "";
  localStorage.setItem("biology_last_studied_subject", currentSubjectId);
  localStorage.setItem("biology_last_lesson_" + currentSubjectId, String(lesson.id));
  localStorage.setItem("biology_last_title", getTitle(lesson));
  localStorage.setItem("biology_last_chapter", getChapter(lesson));
  renderLastStudyCard();
  const url = makeBunnyEmbed(lesson.link);
  $("playerLabel").textContent = getChapter(lesson);
  $("currentTitle").textContent = getTitle(lesson);
  $("currentDescription").textContent = getDescription(lesson);
  $("completeBtn").disabled = false;
  const isLessonDone = completed.has(String(lesson.id));
  $("completeBtn").textContent = isLessonDone ? "✓ تەواو کراوە" : "✓ تەواو بوو";
  $("copyVideoBtn").hidden = !isLessonDone || !url;
  const wrap = $("videoWrap");
  if (url) {
    const iframe = document.createElement("iframe");
    iframe.src = url; iframe.title = getTitle(lesson);
    iframe.allow = "accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    wrap.replaceChildren(iframe);
    const bunnyId = makeBunnyEmbed(lesson.link).match(/\/embed\/387939\/([^?]+)/)?.[1];
    if (bunnyId) attachBunnyPlayback(iframe, bunnyId);
  } else {
    wrap.innerHTML = `<div class="player-placeholder"><div class="play-symbol">!</div><h2>لینکی ڤیدیۆ بەردەست نییە</h2><p>لینکی ئەم وانەیە لە JSON پشکنین بکە.</p></div>`;
  }
  renderLessons();
  if (window.innerWidth < 850) $("videoWrap").scrollIntoView({behavior:"smooth",block:"center"});
}
$("completeBtn").addEventListener("click", () => {
  if (selectedId == null) return;
  const id = String(selectedId);
  if (completed.has(id)) completed.delete(id); else completed.add(id);
  saveDone(); updateProgress(); renderLessons();
  const isDone = completed.has(id);
  $("completeBtn").textContent = isDone ? "✓ تەواو کراوە" : "✓ تەواو بوو";
  const lesson = lessons.find(item => String(item.id) === id);
  $("copyVideoBtn").hidden = !isDone || !lesson || !makeBunnyEmbed(lesson.link);
});
async function copyLessonVideoLink(lessonId) {
  const lesson = lessons.find(item => String(item.id) === String(lessonId));
  if (!lesson || !completed.has(String(lesson.id))) return;
  const videoUrl = makeBunnyEmbed(lesson.link);
  if (!videoUrl) { showToast("لینکی ڤیدیۆی ئەم وانەیە بەردەست نییە."); return; }
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(videoUrl);
    } else {
      const field = document.createElement("textarea");
      field.value = videoUrl;
      field.style.position = "fixed"; field.style.opacity = "0";
      document.body.appendChild(field); field.select();
      const copied = document.execCommand("copy");
      field.remove();
      if (!copied) throw new Error("copy failed");
    }
    showToast("لینکی ڤیدیۆی " + getTitle(lesson) + " کۆپی کرا.");
  } catch(error) {
    showToast("کۆپیکردنی لینک سەرکەوتوو نەبوو.");
  }
}
async function copySelectedLessonVideoLink() {
  if (selectedId != null) await copyLessonVideoLink(selectedId);
}
$("copyVideoBtn").addEventListener("click", copySelectedLessonVideoLink);
$("searchInput").addEventListener("input", e => { searchTerm = e.target.value.trim().toLocaleLowerCase(); renderLessons(); });
$("chapterFilter").addEventListener("change", e => { activeChapter = e.target.value; renderChapters(); renderLessons(); });
$("themeBtn").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("biology_theme", document.body.classList.contains("dark") ? "dark" : "light");
});
if (localStorage.getItem("biology_theme") === "dark") document.body.classList.add("dark");

function normalizeJson(parsed) {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && Array.isArray(parsed.details)) return parsed.details;
  if (parsed && Array.isArray(parsed.lessons)) return parsed.lessons;
  throw new Error('فۆرماتی JSON ناسراو نییە؛ پێویستە details یان lessons ـی تێدا بێت.');
}
async function readManifest() {
 // تەنها ناوی فایلەکان لێرەیە؛ ناوەڕۆکی JSON لە Private Storage ـەوە وەردەگیرێت.
 manifestFiles = ["bayalogy.json", "kurdish.json", "arabic.json", "english.json", "birkary.json"];
 return manifestFiles;
}
function filesForSubject(subject) {
 const names = manifestFiles.map(path => {
  const filename = String(path).split("/").pop();
  return {path:filename,base:filename.replace(/\.json$/i,"").trim().toLowerCase()};
 });
 const aliasSet = new Set(subject.aliases.map(alias => String(alias).trim().toLowerCase()));
 const matches = names.filter(file => aliasSet.has(file.base));
 if (subject.id === "biology") return (matches.length ? matches : names).map(file => file.path);
 return matches.map(file => file.path);
}
function renderSubjects() {
 const grid = $("subjectGrid");
 grid.innerHTML = SUBJECTS.map(subject => {
  const files = filesForSubject(subject), available = files.length > 0;
  return '<button class="subject-card is-open" data-subject="' + subject.id + '">' +
   '<span class="subject-icon">' + subject.icon + '</span><span class="subject-status">' + (available ? "بەردەستە" : "پرسیارە وەزارییەکان") + '</span>' +
   '<strong>' + subject.name + '</strong><small>' + (available ? toDigits(files.length) + " فایل دۆزرایەوە" : "پرسیار و وەڵامی وەزاری") + '</small>' +
   '<span class="subject-action">' + (available ? "چوونە ژوورەوە ←" : "بینینی پرسیارەکان ←") + '</span></button>';
 }).join("");
 grid.querySelectorAll(".subject-card.is-open").forEach(button => button.addEventListener("click", () => openSubject(button.dataset.subject)));
}
function makeBunnyEmbed(value) {
 const raw = String(value || "").trim();
 if (!raw) return "";
 const marker = "https://iframe.mediadelivery.net/embed/387939/";
 const markerIndex = raw.indexOf(marker);
 const clean = raw.split(/[?#]/)[0];
 const id = markerIndex >= 0
  ? raw.slice(markerIndex + marker.length).split(/[/?#]/)[0]
  : clean.split("/").pop();
 if (!id) return "";
 return marker + encodeURIComponent(id) + "?autoplay=true&loop=false&muted=false&preload=true&responsive=true";
}
async function loadSubjectLessons(subject) {
 const files = filesForSubject(subject);
 if (!files.length) throw new Error("فایلی JSON بۆ ئەم بابەتە لە Private Storage نییە.");
 const results = await Promise.all(files.map(async path => {
  try {
   const payload = await activationRequest({
    action:"get_lesson_json",
    device_token:getDeviceToken(),
    filename:path.split("/").pop()
   });
   if (!payload || !payload.data) throw new Error("داتای وانەکان بەردەست نییە.");
   return {path:path,items:normalizeJson(payload.data)};
  } catch(error) { return {path:path,error:error.message,items:[]}; }
 }));
 const loaded=[], usedIds=new Set();
 for (const result of results.sort((x,y)=>x.path.localeCompare(y.path))) {
  for (const [index,item] of result.items.entries()) {
   if (!item || typeof item !== "object") continue;
   const originalId=item.id ?? (result.path+"-"+(index+1)); let id=String(originalId);
   if (usedIds.has(id)) id=result.path+"::"+id;
   let suffix=2; while(usedIds.has(id)) id=result.path+"::"+originalId+"-"+(suffix++);
   usedIds.add(id); loaded.push({...item,id:id});
  }
 }
 const failed=results.filter(x=>x.error);
 if (!loaded.length) throw new Error(failed.map(x=>x.path+": "+x.error).join(" | ") || "هیچ وانەیەکی دروست نەدۆزرایەوە.");
 return {lessons:sorted(loaded),files:files.length,failed:failed};
}
let currentMinistryQuestions = [];
let quizAnswers = {};
let quizIndex = 0;
let quizActive = false;
function renderMinistryQuestions() {
 const list = $("ministryQuestionList");
 const search = $("ministryQuestionSearch").value.trim().toLocaleLowerCase();
 const year = $("ministryQuestionYear").value;
 const items = currentMinistryQuestions.filter(item => {
  const yearMatch = year === "all" || item.exam_year === year;
  return yearMatch && (item.question + " " + item.exam_year).toLocaleLowerCase().includes(search);
 });
 $("ministryQuestionCount").textContent = toDigits(items.length) + " پرسیار";
 const eligible = items.filter(item => Array.isArray(item.options) && item.options.length === 4 && item.options.every(Boolean));
 $("startQuizButton").disabled = eligible.length === 0;
 $("quizAvailability").textContent = eligible.length ? toDigits(eligible.length)+" پرسیار بۆ تاقیکردنەوە" : "پرسیاری ABCD ئامادە نییە.";
 if (!items.length) {
  list.innerHTML = '<div class="question-empty">هیچ پرسیارێک بۆ ئەم گەڕانە نەدۆزرایەوە.</div>';
  return;
 }
 list.innerHTML = items.map((item,index) =>
  '<article class="ministry-question-item quiz-question-preview"><div class="ministry-question-number">'+toDigits(index+1)+'</div><div class="ministry-question-copy"><strong>'+escapeHtml(item.question)+'</strong><small>وەزارەت · '+escapeHtml(item.exam_year)+'</small></div></article>'
 ).join("");
}
function startQuiz() {
 const search = $("ministryQuestionSearch").value.trim().toLocaleLowerCase();
 const year = $("ministryQuestionYear").value;
 const pool = currentMinistryQuestions.filter(item =>
  (year === "all" || item.exam_year === year) &&
  (item.question+" "+item.exam_year).toLocaleLowerCase().includes(search) &&
  Array.isArray(item.options) && item.options.length===4 && item.options.every(Boolean)
 );
 if (!pool.length) return;
 quizAnswers = {}; quizIndex = 0; quizActive = true;
 $("ministryQuestionList").hidden = true;
 $("quizReview").hidden = true;
 $("quizStage").hidden = false;
 $("startQuizButton").hidden = true;
 renderQuizQuestion(pool);
}
function currentQuizPool() {
 const search = $("ministryQuestionSearch").value.trim().toLocaleLowerCase();
 const year = $("ministryQuestionYear").value;
 return currentMinistryQuestions.filter(item =>
  (year==="all" || item.exam_year===year) &&
  (item.question+" "+item.exam_year).toLocaleLowerCase().includes(search) &&
  Array.isArray(item.options) && item.options.length===4 && item.options.every(Boolean)
 );
}
function renderQuizQuestion(pool=currentQuizPool()) {
 const item=pool[quizIndex], stage=$("quizStage");
 if(!item){finishQuiz(pool);return;}
 const letters=["A","B","C","D"];
 stage.innerHTML='<div class="quiz-card"><div class="quiz-progress"><span>پرسیاری '+toDigits(quizIndex+1)+' لە '+toDigits(pool.length)+'</span><span>'+toDigits(Math.round((quizIndex/pool.length)*100))+'%</span></div><div class="quiz-progress-track"><i style="width:'+((quizIndex/pool.length)*100)+'%"></i></div><h3>'+escapeHtml(item.question)+'</h3><div class="quiz-options">'+item.options.map((option,i)=>'<button type="button" class="quiz-option '+(quizAnswers[item.id]===letters[i]?'selected':'')+'" data-quiz-answer="'+letters[i]+'"><b>'+letters[i]+'</b><span>'+escapeHtml(option)+'</span></button>').join('')+'</div><div class="quiz-navigation"><button type="button" id="quizPrev" '+(quizIndex===0?'disabled':'')+'>پێشوو</button><button type="button" id="quizNext" '+(!quizAnswers[item.id]?'disabled':'')+'>'+(quizIndex===pool.length-1?'تەواوکردنی تاقیکردنەوە':'پرسیاری دواتر')+'</button></div></div>';
 stage.querySelectorAll("[data-quiz-answer]").forEach(btn=>btn.addEventListener("click",()=>{
  quizAnswers[item.id]=btn.dataset.quizAnswer; renderQuizQuestion(pool);
 }));
 $("quizPrev").addEventListener("click",()=>{if(quizIndex>0){quizIndex--;renderQuizQuestion(pool);}});
 $("quizNext").addEventListener("click",()=>{if(!quizAnswers[item.id])return;if(quizIndex<pool.length-1){quizIndex++;renderQuizQuestion(pool);}else finishQuiz(pool);});
}
async function finishQuiz(pool) {
 quizActive=false;
 const stage=$("quizStage"), review=$("quizReview");
 stage.hidden=true; review.hidden=false;
 review.innerHTML='<div class="question-empty">ئەنجامی تاقیکردنەوە پشکنین دەکرێت...</div>';
 try {
  const result=await activationRequest({action:"submit_ministry_quiz",device_token:getDeviceToken(),answers:pool.map(item=>({id:item.id,selected:quizAnswers[item.id]||null}))});
  const rows=result.review||[];
  const correct=rows.filter(row=>row.is_correct).length;
  review.innerHTML='<div class="quiz-result-hero"><strong>'+toDigits(correct)+' / '+toDigits(rows.length)+'</strong><span>نمرەی تاقیکردنەوە · '+toDigits(rows.length?Math.round(correct/rows.length*100):0)+'%</span><button type="button" id="retryQuizButton">دووبارە تاقیکردنەوە</button></div><h3 class="quiz-review-title">پێداچوونەوەی هەموو وەڵامەکان</h3>'+rows.map((row,i)=>'<article class="quiz-review-item '+(row.is_correct?'is-correct':'is-wrong')+'"><h4><span>'+toDigits(i+1)+'</span>'+escapeHtml(row.question)+'</h4><p class="quiz-selected"><b>وەڵامی تۆ:</b> '+(row.selected?'<strong>'+row.selected+' ــ '+escapeHtml(row.selected_text||"")+'</strong>':'<strong>وەڵامت نەداوەتەوە</strong>')+'</p><p class="quiz-correct"><b>وەڵامی ڕاست:</b> <strong>'+row.correct_option+' ــ '+escapeHtml(row.correct_text||"")+'</strong></p>'+(row.is_correct?'<span class="quiz-status good">✓ ڕاستە</span>':'<span class="quiz-status bad">✕ هەڵەت کردووە</span>')+(row.answer?'<p class="quiz-explanation">'+escapeHtml(row.answer)+'</p>':'')+'</article>').join("");
  $("retryQuizButton").addEventListener("click",()=>{review.hidden=true;$("ministryQuestionList").hidden=false;$("startQuizButton").hidden=false;startQuiz();});
 } catch(error) {
  review.innerHTML='<div class="question-empty error">'+escapeHtml(error.message||"نەتوانرا ئەنجامەکان پشکنین بکرێن.")+'</div><button type="button" id="retrySubmitQuiz">هەوڵدانەوە</button>';
  $("retrySubmitQuiz").addEventListener("click",()=>finishQuiz(pool));
 }
}
$("startQuizButton").addEventListener("click",startQuiz);
async function loadMinistryQuestions(subjectId) {
 const section=$("ministryQuestionsSection"),list=$("ministryQuestionList");
 section.hidden=false; list.hidden=false; $("quizStage").hidden=true; $("quizReview").hidden=true; $("startQuizButton").hidden=false;
 list.innerHTML='<div class="question-empty">پرسیارە وەزارییەکان بار دەکرێن...</div>';
 $("ministryQuestionSearch").value="";
 $("ministryQuestionYear").innerHTML='<option value="all">هەموو ساڵەکان</option>';
 try {
  const result=await activationRequest({action:"get_ministry_questions",device_token:getDeviceToken(),subject_id:subjectId});
  currentMinistryQuestions=Array.isArray(result.questions)?result.questions:[];
  const years=[...new Set(currentMinistryQuestions.map(item=>String(item.exam_year)))];
  years.sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}));
  $("ministryQuestionYear").innerHTML='<option value="all">هەموو ساڵەکان</option>'+years.map(value=>'<option value="'+escapeHtml(value)+'">'+escapeHtml(value)+'</option>').join("");
  renderMinistryQuestions();
 } catch(error) {list.innerHTML='<div class="question-empty error">'+escapeHtml(error.message||"نەتوانرا پرسیارەکان بار بکرێن.")+'</div>';}
}
$("ministryQuestionSearch").addEventListener("input",()=>{if(!quizActive)renderMinistryQuestions();});
$("ministryQuestionYear").addEventListener("change",()=>{if(!quizActive)renderMinistryQuestions();});

async function openSubject(subjectId) {
 const subject=SUBJECTS.find(x=>x.id===subjectId); if(!subject) return;
 localStorage.setItem("biology_last_subject", subjectId);
 $("subjectHome").hidden=true; $("courseLayout").hidden=false;
 $("courseTitle").textContent=subject.name+(subject.id==="biology"?" ١٢":"");
 $("welcomeTitle").textContent="وانەکانی "+subject.name;
  renderYoutubePlaylists(subjectId);
  loadMinistryQuestions(subjectId);
 $("lessonList").innerHTML='<div class="empty-state">وانەکان بار دەکرێن...</div>';
 try {
  const result=await loadSubjectLessons(subject); lessons=result.lessons; activeChapter="all"; selectedId=null;
  renderChapters(); renderLessons(); updateProgress();
  selectedId = null;
  $("playerLabel").textContent = "هیچ وانەیەک هەڵنەبژێردراوە";
  $("currentTitle").textContent = "وانەیەک هەڵبژێرە";
  $("currentDescription").textContent = "لە لیستی وانەکان وانەی دڵخوازت هەڵبژێرە؛ یان لە کۆتا خوێندنەوە بەردەوام بە.";
  $("completeBtn").disabled = true;
  $("videoWrap").innerHTML = '<div class="player-placeholder"><div class="play-symbol">▶</div><h2>ڤیدیۆی وانەکە لێرە پیشان دەدرێت</h2><p>لە لیستی وانەکان وانەیەک هەڵبژێرە</p></div>';
  showToast(toDigits(lessons.length)+" وانە لە "+toDigits(result.files)+" فایل بارکران.");
  if(result.failed.length) console.warn("JSON files could not be loaded:",result.failed);
 } catch(error) { $("lessonList").innerHTML='<div class="empty-state">' + escapeHtml(error.message) + '</div>'; }
}
$("backSubjects").addEventListener("click",()=>{$("courseLayout").hidden=true;$("subjectHome").hidden=false;renderLastStudyCard();window.scrollTo({top:0,behavior:"smooth"});});
async function init() {
 $("year").textContent=new Date().getFullYear();
 $("homeYear").textContent=new Date().getFullYear();
 if (new URLSearchParams(window.location.search).get("admin") === "1") {
   await initializeAdminPanel();
   return;
 }
 await initializePublicCourse();
}
init();
