export const ASSETS_SIZE = { lake: 2_450_000, aurora: 2_810_000, silk: 1_960_000 };

export const WELCOME = `Welcome to the Windows 11 web simulation!
=========================================

This is a simulated desktop that runs entirely inside your browser.
Nothing here touches your real computer: every file you create lives in
your browser's IndexedDB storage and survives page refreshes.

Things to try
-------------
 * Double-click icons to open them, right-click for context menus.
 * Press F2 to rename the selected icon, Delete to send it to the Recycle Bin.
 * Open Start (click the Windows logo) and search for apps, settings and files.
 * Hover the maximize button of any window to see Snap Layouts.
 * Drag a window to a screen edge or corner to snap it.
 * Open Settings > Personalization to change theme, accent colour and wallpaper.
 * Open the Terminal and type "help".

Keyboard shortcuts
------------------
Browsers (and your real OS) reserve Win+<key>, Alt+Tab and Alt+F4.
When the page receives them they work as on Windows; otherwise use these:

   Alt+Shift+E   File Explorer          (Win+E)
   Alt+Shift+S   Settings               (Win+I)
   Alt+Shift+D   Show desktop           (Win+D)
   Alt+Shift+L   Lock                   (Win+L)
   Alt+Shift+R   Run dialog             (Win+R)
   Alt+Shift+V   Task View              (Win+Tab)
   Alt+Shift+W   Switch windows         (Alt+Tab)
   Alt+Shift+Q   Close active window    (Alt+F4)
   Alt+Shift+X   Task Manager           (Ctrl+Shift+Esc)
   F2 / Delete   Rename / delete the selected item
`;

export const GETTING_STARTED = `Getting started
===============

Your files are stored locally in this browser (IndexedDB). You can:
  - Create folders and text documents from the right-click "New" menu.
  - Import real files from your computer with the "Import" button in File Explorer.
  - Export any file (right-click > Download) or a full backup (File Explorer > ... > Export backup).

Clearing your browser's site data will erase the simulated filesystem.
`;

export const SHOPPING = `Shopping list
- Coffee beans
- Oat milk
- Notebook
- USB-C cable
`;
