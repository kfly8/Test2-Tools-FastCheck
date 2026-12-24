---
layout: page
title: Side by side with fast-check
---

<div class="vp-doc wide-page">

# Side by side

The original in JavaScript and the port in Perl, both running in your browser. With the same seed, they have to fail on the same run,
then to shrink along the same path to the same counterexample. Change the seed, or the code, and see for yourself.

<ClientOnly><SideBySide /></ClientOnly>

The reports are not written the same way: each one contains code of its own language. The errors differ as well. For this comparison, the port
borrows the strings favored by fast-check, such as `__proto__`: it has [its own ones](/compare/differences#values) otherwise.

To go through everything the module can generate, see [all the arbitraries](/compare/arbitraries).

</div>
