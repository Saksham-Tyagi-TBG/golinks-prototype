var STORAGE_KEY = "golinks";
var links = [
  { space: "personal", alias: "github", url: "https://github.com", desc: "My code", tags: "code" },
  { space: "team", alias: "docs", url: "https://docs.google.com", desc: "Team documents", tags: "notes" }
];
var editing = null; // the link being edited

function get(id) {
  return document.getElementById(id);
}

function showMessage(text) {
  get("message").textContent = text;
}

// Read saved links. If there are none, the two sample links stay.
function loadLinks() {
  try {
    var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved)) links = saved;
  } catch (error) {
    showMessage("Could not load saved links.");
  }
}

// Write all links to the browser's storage.
function storeLinks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
  } catch (error) {
    showMessage("Could not save. This change will be lost on reload.");
  }
}

function findLink(alias, space) {
  for (var i = 0; i < links.length; i++) {
    if (links[i].alias === alias && links[i].space === space) return links[i];
  }
  return null;
}

function isValidUrl(url) {
  if (!url.startsWith("http://") && !url.startsWith("https://")) return false;
  try {
    new URL(url);
    return true;
  } catch (error) {
    return false;
  }
}

function addButton(item, text, index) {
  var button = document.createElement("button");
  button.textContent = text;
  button.dataset.action = text; // what to do
  button.dataset.index = index; // which link
  item.appendChild(button);
}

function showLinks() {
  get("list").textContent = "";
  var word = get("search").value.toLowerCase();
  for (var i = 0; i < links.length; i++) {
    var link = links[i];
    var text = "go/" + link.alias + " → " + link.url + " | " + link.desc + " | " + link.tags + " ";
    if (link.space !== get("space").value || !text.toLowerCase().includes(word)) continue;
    var item = document.createElement("li");
    var name = document.createElement("strong");
    name.textContent = "go/" + link.alias;
    var details = document.createElement("span");
    details.textContent = [link.url, link.desc, link.tags].filter(Boolean).join(" | ");
    item.append(name, details);
    addButton(item, "Open", i);
    if (get("role").value === "editor") {
      addButton(item, "Edit", i);
      addButton(item, "Delete", i);
    }
    get("list").appendChild(item);
  }
}

function fillForm(link) {
  editing = link;
  get("alias").value = link.alias;
  get("url").value = link.url;
  get("desc").value = link.desc;
  get("tags").value = link.tags;
  showMessage("Editing go/" + link.alias);
}

function deleteLink(link) {
  if (!confirm("Delete go/" + link.alias + "?")) return;
  if (editing === link) clearForm();
  links.splice(links.indexOf(link), 1);
  storeLinks();
  showLinks();
}

// One handler for every button in the list.
function handleListClick(event) {
  var action = event.target.dataset.action;
  if (!action) return;
  var link = links[event.target.dataset.index];
  if (action === "Open") window.open(link.url);
  if (action === "Edit") fillForm(link);
  if (action === "Delete") deleteLink(link);
}

function saveLink() {
  var space = get("space").value;
  var alias = get("alias").value.trim().toLowerCase();
  var url = get("url").value.trim();
  var old = findLink(alias, space);

  if (get("role").value === "viewer") return showMessage("Viewers cannot save.");
  if (!/^[a-z0-9_-]+$/.test(alias)) return showMessage("Alias can use letters, numbers, - and _ only.");
  if (!isValidUrl(url)) return showMessage("Enter a full URL starting with http:// or https://");
  if (old && old !== editing) return showMessage("This alias already exists.");

  var link = { space: space, alias: alias, url: url, desc: get("desc").value.trim(), tags: get("tags").value.trim() };
  if (editing) links[links.indexOf(editing)] = link;
  else links.push(link);

  clearForm();
  storeLinks();
  showLinks();
}

function clearForm() {
  editing = null;
  get("alias").value = "";
  get("url").value = "";
  get("desc").value = "";
  get("tags").value = "";
  showMessage("");
}

function cleanAlias(text) {
  return text.trim().toLowerCase().replace(/^go\//, "");
}

function goToAlias() {
  var link = findLink(cleanAlias(get("go").value), get("space").value);
  if (link) window.open(link.url);
  else alert("No such link in this namespace.");
}

function handleGoKey(event) {
  if (event.key === "Enter") goToAlias();
}

function refresh() {
  clearForm();
  showLinks();
}

// Handles addresses like index.html?q=docs (used by the browser shortcut).
function redirectFromAddress() {
  var query = new URLSearchParams(window.location.search).get("q");
  if (!query) return;
  var alias = cleanAlias(query);
  var link = findLink(alias, "personal") || findLink(alias, "team");
  if (link) window.location.replace(link.url);
  else showMessage("No link found for go/" + alias);
}

get("saveButton").onclick = saveLink;
get("goButton").onclick = goToAlias;
get("go").onkeydown = handleGoKey;
get("list").onclick = handleListClick;
get("search").oninput = showLinks;
get("role").onchange = refresh;
get("space").onchange = refresh;

loadLinks();
showLinks();
redirectFromAddress();