# Credits

- [fast-check](https://github.com/dubzzz/fast-check), by Nicolas Dubien and its contributors, under the MIT License. The module is a port of it, and
  this site runs it to compare both.
- [zeroperl](https://github.com/6over3/zeroperl), Perl compiled to WebAssembly, along with
  [zeroperl-ts](https://github.com/6over3/zeroperl-ts), under the Apache License 2.0.
- [Perl](https://www.perl.org/) and its core modules, among which Test2, under the same terms as Perl itself: the Artistic License or the GNU General
  Public License.
- [VitePress](https://vitepress.dev/) and [CodeMirror](https://codemirror.net/), under the MIT License.

## Perl in a browser

Some modules written in C cannot be loaded there. The site has [replacements](https://github.com/kfly8/Test2-Tools-FastCheck/tree/main/site/perl) covering
what the examples need: `POSIX` and `Storable` only have a few functions. There are no processes, no network and no files besides the
ones of a run. The installed module does not have any of these limitations.
