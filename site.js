// Connects the static page in #app to docsify. Runs before docsify starts.
(function () {
    var app = document.getElementById('app');
    var page = app.getAttribute('data-page'); // '' on the home page
    var title = document.title;
    var base = location.pathname.replace(/[^/]*$/, '');
    var ownRoute = '/' + page;

    // docsify routes that have a static page, such as '/getting_started'.
    var files = { '/': './' };
    app.querySelectorAll('.sidebar-nav a[href$=".html"]').forEach(function (a) {
        var href = a.getAttribute('href');
        files['/' + href.replace(/\.html$/, '')] = href;
    });

    // Image sizes and loading hints, to put back after docsify renders.
    var images = Array.from(app.querySelectorAll('img[data-origin]'));

    // A chapter page opens its own docsify route. '#some-heading' keeps working,
    // and so do old home page links without a slash, such as '#getting_started'.
    var id = location.hash.slice(1);
    if (id.charAt(0) !== '/' && (page || (id && document.getElementById(id)))) {
        history.replaceState(null, '', '#' + ownRoute + (id ? '?id=' + id : ''));
    }

    var route = location.hash.slice(1).split('?')[0] || '/';
    var main = app.querySelector('#main').innerHTML;
    var sidebar = app.querySelector('.sidebar-nav').innerHTML;
    if (route !== ownRoute) {
        // A hash link to another chapter: show docsify's loading text instead.
        app.removeAttribute('style');
        app.innerHTML = '';
    }

    function connect(hook, vm) {
        // Keep the static text on screen while docsify fetches the markdown.
        hook.mounted(function () {
            if (route !== ownRoute) return;
            document.getElementById('main').innerHTML = main;
            document.querySelector('.sidebar-nav').innerHTML = sidebar;
        });

        hook.afterEach(function (html, next) {
            images.forEach(function (img) {
                var origin = 'data-origin="' + img.getAttribute('data-origin') + '"';
                var hints = ['width', 'height', 'loading', 'fetchpriority'].map(function (name) {
                    return img.hasAttribute(name) ? ' ' + name + '="' + img.getAttribute(name) + '"' : '';
                });
                html = html.replace(origin, origin + hints.join(''));
            });
            next(html);
        });

        // Link to the static pages of other chapters instead of to hash routes.
        hook.doneEach(function () {
            if (vm.route.path === ownRoute) document.title = title;
            document.querySelectorAll('.sidebar-nav a, #main a').forEach(function (a) {
                var match = /^#(\/[^?]*)$/.exec(a.getAttribute('href') || '');
                if (match && files[match[1]] && match[1] !== vm.route.path) {
                    a.setAttribute('href', files[match[1]]);
                }
            });
        });
    }

    window.$docsify = {
        homepage: 'index.md',
        basePath: base,
        name: 'Gtk Theming Guide',
        nameLink: base,
        disqus: 'cruelplatypus67',
        themeColor: '#EE6C62',
        ga: 'G-3N4WMPMVTM',
        loadSidebar: true,
        coverpage: false,
        search: 'auto',
        subMaxLevel: 2,
        auto2top: true,
        plugins: [connect],
    };
})();
