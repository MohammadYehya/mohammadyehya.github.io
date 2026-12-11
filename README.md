# mohammadyehya.github.io

My portfolio, live at [mohammadyehya.github.io](https://mohammadyehya.github.io).

The site holds no content of its own. Everything it shows, from projects and skills to the CV, lives in my [MohammadYehya](https://github.com/MohammadYehya/MohammadYehya/tree/main/site) repo, which publishes it as `data.json`. The site fetches that when someone visits, so changing what it says doesn't need a rebuild.

To run it locally, with MohammadYehya cloned next to this repo:

```
npm install
npm run data
npm run dev
```

`npm run data` publishes MohammadYehya's content into `public/MohammadYehya`, the same way the live publish does.

The grain look on the Home page was inspired by [Keita Yamada's portfolio](https://p5aholic.me). The code is my own.
