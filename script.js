// All links are kept in this list. Refreshing the page resets it.
var links = [
  { space: "personal", alias: "github", url: "https://github.com", desc: "My code", tags: "code" },
  { space: "team", alias: "docs", url: "https://docs.google.com", desc: "Team documents", tags: "notes" }
];
var editing = null; // the link being edited

function get(id) {
  return document.getElementById(id);
}

function findLink(alias) {
  return links.find(function (link) {
    return link.space === get("space").value && link.alias === alias;
  });
}

function addButton(item, text, action) {
  var button = document.createElement("button");
  button.textContent = text;
  button.onclick = action;
  item.appendChild(button);
}

function showLinks() {
  get("list").textContent = "";
  var word = get("search").value.toLowerCase();
  links.forEach(function (link) {
    var text = "go/" + link.alias + " → " + link.url + " | " + link.desc + " | " + link.tags + " ";
    if (link.space !== get("space").value || !text.toLowerCase().includes(word)) return;
    var item = document.createElement("li");
    item.textContent = text;
    addButton(item, "Open", function () { window.open(link.url); });
    if (get("role").value === "editor") {
      addButton(item, "Edit", function () {
        editing = link;
        get("alias").value = link.alias;
        get("url").value = link.url;
        get("desc").value = link.desc;
        get("tags").value = link.tags;
      });
      addButton(item, "Delete", function () {
        links.splice(links.indexOf(link), 1);
        showLinks();
      });
    }
    get("list").appendChild(item);
  });
}

function saveLink() {
  var alias = get("alias").value.trim().toLowerCase();
  var url = get("url").value.trim();
  var old = findLink(alias);
  if (get("role").value === "viewer") return get("message").textContent = "Viewers cannot save.";
  if (alias === "") return get("message").textContent = "Type an alias.";
  if (!url.startsWith("http://") && !url.startsWith("https://")) return get("message").textContent = "URL must start with http:// or https://";
  if (old && old !== editing) return get("message").textContent = "This alias already exists.";
  if (editing) links.splice(links.indexOf(editing), 1);
  links.push({ space: get("space").value, alias: alias, url: url, desc: get("desc").value, tags: get("tags").value });
  clearForm();
  showLinks();
}

function clearForm() {
  editing = null;
  ["alias", "url", "desc", "tags", "message"].forEach(function (id) {
    get(id).value = "";
    get(id).textContent = "";
  });
}

get("saveButton").onclick = saveLink;
get("search").oninput = showLinks;
get("role").onchange = function () { clearForm(); showLinks(); };
get("space").onchange = function () { clearForm(); showLinks(); };
get("goButton").onclick = function () {
  var link = findLink(get("go").value.trim().toLowerCase().replace("go/", ""));
  if (link) window.open(link.url);
  else alert("No such link in this namespace.");
};
showLinks();