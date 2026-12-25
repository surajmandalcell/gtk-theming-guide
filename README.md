# Gtk theming guide 
[Welp I'm no longer working on this so any pull request is appreciated]

[![Code Triagers Badge](https://www.codetriage.com/surajmandalcell/gtk-theming-guide/badges/users.svg)](https://www.codetriage.com/surajmandalcell/gtk-theming-guide)

A novice guide to making gtk theme!

Visit here https://gtkthemingguide.now.sh to see full documentation

![](_media/thumbnail.png)  


### Editing the guide
Edit the `.md` files. The `.html` pages, `sitemap.xml`, `llms.txt` and `llms-full.txt` are generated from them, so run this before you commit:

```sh
npm ci --prefix tools/seo
npm run build --prefix tools/seo
```

A new page needs a link in `_sidebar.md` and a title and description in `tools/seo/build.mjs`.

### Also see
 - [CREDITS](CREDITS.md)
 - [LICENSE - GNU GPL V3](LICENSE.md)
