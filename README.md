# MOC Tree

Structure your notes without folders. Folder notes (MOCs, "maps of content") list their children in a property, and MOC Tree shows them as a tree in the sidebar. A note can live in several folders at once, file names don't matter, and the structure stays plain Markdown that works without the plugin.

Works on desktop and mobile (phone and tablet, touch and pen). Fully offline, no network access.

![Structure sidebar with colored branches, an embedded folder and the context menu](docs/images/tree.png)

## Why

Real folders force every note into exactly one place, and renaming or moving files breaks things in other tools. MOC Tree keeps the files flat (for example with timestamp file names) and puts the structure into the notes themselves:

- **A folder is a note.** Any note with a `children` property is a folder. It can have its own text, like an introduction or cross-references.
- **Several parents.** A note can be filed in more than one folder, each with its own position.
- **Order you choose.** Entries appear in the order of the `children` list, not alphabetically.
- **Structure vs. links.** Links in `children` form the tree; links in the note text are cross-references. Both are real Obsidian links, so the graph view, backlinks and renaming work as usual.
- **Stable file names.** Notes keep their file name (for example a timestamp) for good; the title lives in a property. Renaming a title or moving a note never renames or moves a file, so sync tools see fewer changes and fewer conflicts.
- **Sync-friendly.** Moving a note changes only two lines in two folder notes. Notes themselves are never touched when you rearrange the tree.
- **Hardly any real folders.** One folder for all notes is enough; the structure lives in the folder notes.

![The files themselves: one flat folder with timestamp names. The tree above is built from them.](docs/images/files.png)

## How it works

A managed note has a title, and its aliases contain the title (plus any further names you like):

```yaml
---
title: Lenses
aliases: [Lenses, Optical lenses]
---
```

A folder note lists its children, one link per line:

```yaml
---
title: Physics
aliases: [Physics]
children:
  - "[[202611091530124]]"
  - "[[202611091600451]]"
---
Free text of the folder note. Links here, like [[202611101200038]], are cross-references.
```

Folder notes that are not filed anywhere form the top level of the tree. Notes that are in no folder appear under **Orphans**.

MOC Tree manages the notes in the **Folder for new notes** (default `Zettel`) and in the **Managed folders** you choose in the settings, including their subfolders. Choose the vault root to manage the whole vault.

## Installation

In Obsidian, open **Settings → Community plugins → Browse**, search for **MOC Tree**, then select **Install** and **Enable**. The structure sidebar opens right away.

## Getting started

1. Install and enable the plugin (see Installation).
2. In **Settings → MOC Tree**, set the **Folder for new notes** and, if you have existing notes, add their folders under **Managed folders**.
3. Open the sidebar with the command **Open structure**.
4. Create notes with the commands **New note** and **New folder note**, or with **New note here** / **New folder note here** in the context menu of a folder in the tree.
5. Existing notes without a title: run **Add missing titles**. It proposes the first heading or the file name for each note; you check the list, then the titles are added.
6. Recommended: install the community plugin "Front Matter Title" (property `title`), so tabs, graph view and quick switcher show titles instead of file names.

## Features

### Structure sidebar

- Tree built from the `children` lists, notes shown with their title.
- Click a note to open it, click a folder to expand or collapse it. Double-click, Ctrl-click or **Open** in the menu opens the folder note itself. If the folder note has its own text, the right third of its row opens it.
- Shift-click expands or collapses a folder with all subfolders (on touch devices: **Expand all subfolders** in the menu).
- The active note and the path to it are highlighted. **Reveal active note in structure** (command, sidebar button, file menu) expands the path and scrolls to the note; for notes in several folders, each call jumps to the next place.
- Markers for notes in several folders, notes outside the managed folders, missing notes and notes without a title. Hover or tap a marker for details.
- **Folders** section: real folders shown read-only below the tree (setting **Shown folders**), with all file types, for example a media folder.
- Expanded folders are remembered per device, so syncing doesn't overwrite another device's view.
- **Sidebar size**: Compact, Normal or Large.

### Search

- The search field filters the tree by title and aliases and shows the folders on the way to each hit.
- Several words in any order; `"quoted words"` must appear together. Case and accents don't matter.
- With fewer than 10 hits, similar hits are added (other word forms, small typos) and marked.
- The toolbar switch **Also search note text** includes the note text and shows where the words were found.
- **Search in folder** (context menu of a folder) limits the search to that branch or folder; the line **In: …** below the search field shows the scope, ✕ removes it.

![Search limited to a folder, with a hit in the note text](docs/images/search.png)

### Filing and reordering

- **Desktop:** drag and drop. Drop on the middle of a folder to put the entry at its end, on the top or bottom edge of a row to place it before or after. Hold Ctrl (macOS: ⌘) before dragging to file the entry additionally instead of moving it.
- **Touch and desktop:** **Move** or **Also file in** in the context menu selects the entry; then choose **Put here** on a folder or **Put below** on any entry. **Move up** / **Move down** change the order, **Remove from folder** unfiles an entry.
- **Convert to folder** / **Convert to note** turn a note into a folder note and back. If a folder still has entries, you choose whether they move to the parent folder.
- **Phone:** press and hold an entry to open its menu in a panel below the tree. The tree stays visible and can be scrolled meanwhile.

<img src="docs/images/phone.png" width="300" alt="Structure sidebar on a phone with the menu panel below the tree">

### Titles and links

- The file name stays as it is; the title lives in the `title` property. **Change title** (context menu, file menu) updates `title` and `aliases` in one step. When you edit `title` by hand, the old title in `aliases` is replaced as well.
- Links without display text (`[[202611091530124]]`) show the current title of the target in Reading view and Live Preview, so links stay up to date without rewriting other files.
- Type `@@` in the editor to insert a link by searching titles and aliases.
- Tip: for titles in tabs, graph and quick switcher, combine it with the community plugin "Front Matter Title" (property `title`).

### More

- **Start folder note** (setting): its `children` define the order of the top level, and the note itself is hidden. **Create start folder note** sets one up from the current top-level folders.
- **Color** for top-level folders: the whole branch gets a color accent (stored as `moc-color` in the folder note).
- **Shortcuts:** a note with `moc-command: <command id>` runs that command when clicked, for example to open a view of another plugin right where it belongs in your structure. Create one with **New shortcut** (command or folder menu).
- **Embedded folders:** a note with `moc-folder: <path>` shows a real folder read-only at that place in the tree (**Embed folder here** in the folder menu).
- **Trash:** **Move to trash** adds the tag `trash` (configurable). The note disappears from the tree but keeps its places, so **Restore** brings it back. **Delete permanently** and **Empty trash** remove notes for good.
- **Check structure** (command): lists duplicate entries, links to missing notes and folders that contain themselves, and cleans up what you select.
- The context menu also offers Obsidian's file actions (rename, delete, open in new tab or window, reveal, copy path).

## Properties

| Property | Where | Meaning |
|---|---|---|
| `title` | every managed note | Name shown in the tree, in search and in links |
| `aliases` | every managed note | Contains the title, plus further names |
| `children` | folder notes | Ordered list of links to the entries (name configurable as **Structure property**) |
| `moc-color` | top-level folder notes | `red`, `orange`, `yellow`, `green`, `cyan`, `blue`, `purple` or `pink` |
| `moc-command` | normal notes | Command id; clicking the note runs the command |
| `moc-folder` | normal notes | Path of a real folder shown at this place in the tree |
| `tags: [trash]` | any managed note | Note is in the trash (tag configurable) |

MOC Tree edits only the lines it needs to change and leaves the rest of the properties as they are: comments, quoting, formatting and properties of other plugins stay untouched. If it cannot edit a note safely, it changes nothing and shows a notice.

## Structure file for AI tools

With file names like `202611091530124`, an AI assistant reading your vault (for example through a Git repository) can't see the structure. If the setting **Structure file** is on, MOC Tree keeps two files up to date in the **Folder for AI files** (default `.ai-context/`, shared with other plugins, one subfolder each):

- `moc-tree/structure.md`: explanation of the format, the tree of folders, orphans and trash. Small enough to read in full.
- `moc-tree/notes.md`: table of all notes (file name → title, aliases, folders), for targeted searching.

The command **Write structure file for AI tools** writes them once, without the setting.

Folders starting with a dot are hidden in Obsidian and not transferred by Obsidian Sync. With Git, Syncthing or similar, exclude the folder (`.gitignore`, `.stignore`), or commit it if an AI should read it from the repository. All devices generate the same file from the same notes. For the rare conflict, add this to the vault's `.gitattributes`; Git then keeps both versions without conflict markers, and the plugin rewrites the file shortly after:

```
.ai-context/** merge=union
```

To point an AI assistant to the files, add something like this to the vault's `CLAUDE.md` or `AGENTS.md`:

```markdown
## Note structure (plugin MOC Tree)

Notes are structured without folders; file names are mostly numbers. The folder tree is in
`.ai-context/moc-tree/structure.md`, all notes with title and folders in `notes.md` in the same
folder (hidden, generated automatically). Read `structure.md` first, search `notes.md` only
selectively; never edit either. The structure is changed only through the `children`
property of folder notes.
The files may lag behind the latest commits (they are updated on the next sync of a device
running Obsidian). For notes changed after that, read `title` and `children` directly from
their properties.
```

## API for other plugins

Other plugins can create managed notes through `app.plugins.getPlugin('moc-tree')?.api` (type `MocTreeApi` in `src/api.ts`, `version: 1`): `create_note(title, { interactive?, open? })`. The coupling is optional; without MOC Tree they should keep working.

## Privacy

MOC Tree works only inside your vault and makes no network requests. To build the tree it lists all files of the vault and reads their properties (and, for "Also search in text", their text); it changes notes only line by line when you file, retitle or create them through it, and otherwise writes only the structure file for AI tools and its own settings.

## Language

The interface is available in English and German and follows Obsidian's language setting.

## Compatibility and feedback

Tested on Linux and Android; iOS, iPadOS, macOS and Windows should work but are untested. Bug reports and feature requests are always welcome: please open an [issue](https://github.com/JosiaStrobel/moc-tree/issues).

## Development

```bash
npm install
npm run dev       # watch build
npm run build     # production build with type check
npm run lint
npm test
npm version patch # bump version in manifest.json and versions.json
```

## License

[0BSD](LICENSE)
