# Rahym Faisal Khan

[Live portfolio](https://rahymfaisalkhan.github.io/)

GitHub Pages publishes the root of main. Preview locally with
`python3 -m http.server 8057 --bind 127.0.0.1` at http://127.0.0.1:8057/.

## Adding a project

Copy an article inside the projects section of index.html. Give it a unique ID,
a short heading, and one or more space-separated topics from the map buttons.
Use a public repository link only when the work can be shared.

```html
<article id="unique-project-slug" data-topics="ml systems">
  <h3>Project title</h3>
  <p>Describe the problem, your contribution, tools and a verified result.</p>
</article>
```

The search index and graph results come from those articles. Set data-label
for a shorter graph link. The existing topics are research, ml, systems,
software, health, teaching and industry. An item tagged with multiple topics
connects those hubs. Small background dots are decorative. The number of
hubs stays fixed as the collection grows.

Keep cv.pdf redacted for public distribution. Review ongoing roles, thesis
status and expected graduation date before each application cycle.
