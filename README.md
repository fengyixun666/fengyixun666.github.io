# 冯一洵的个人主页

[个人主页](https://fengyixun666.github.io/) · [简历项目](https://fengyixun666.github.io/#experience) · [近期探索](https://fengyixun666.github.io/#explorations)

主页用 Node.js 22 及以上版本生成静态 HTML，只使用 Node 内置模块。GitHub Pages 从 main 分支根目录发布。直接打开生成后的 `index.html` 也可以离线预览。

## 新增一个简历项目

在 `content/projects/` 新建一份 JSON。文件名使用小写字母、数字和短横线，例如 `my-project.json`，它决定项目链接。建议长期保留这个文件名。

```json
{
  "order": 25,
  "category": "世界动作模型",
  "title": "项目名称",
  "subtitle": "任务与平台",
  "role": "我负责的部分",
  "summary": "研究问题、我的方法和有实验依据的结果"
}
```

必填项是 `title`、`category` 和 `summary`。按 `order` 从小到大排序，同类项目自动归组，类别按钮随项目生成。用 `links` 放公开链接，格式为键值对，键是按钮名称，值是 HTTPS 地址。将 `exploration` 设为 `true` 可收录在「近期探索」。

## 增加详情和演示

1. **详情页**　在 JSON 旁添加同名 HTML 片段，例如 `my-project.html`。每一项简历工作对应一个 section。系统从 `data-title` 生成详情目录，从 `data-brief` 生成首页可点击的摘要。用项目名前缀保证章节 ID 全站唯一。延伸章节加 `data-extra`，只出现在详情页。
2. **个人贡献**　在 JSON 填写 `contribution`，可选 `question`、`tags` 和 `metrics`。指标格式为由「指标名、数值、实验条件」组成的三元组数组。
3. **视频**　在 `videos` 中按唯一 ID 登记标题、文件与可选章节，在正文插入 `{{video:my-project-demo}}`。视频章节每项为起始秒数、标签、可选结束秒数。文件路径相对 `assets/`，详情 HTML 中手写的图片路径以 `../assets/` 开头。
4. **首页精选**　有详情页的正式项目可设置 `featured`，填 `poster` 封面、`description` 简介和 `result` 结果。可再加 `preview` 静音短片、`label` 片段来源和 `demo` 默认播放的视频 ID。建议首屏精选两项，其他内容保留在项目目录。

```html
<section class="study" id="my-project-eval" data-title="评测" data-brief="简历中的一项工作和结果">
  <h2>评测问题</h2>
  <p>说明数据、基线、个人贡献和结论。</p>
</section>
```

实例如 [LingBot-VA 项目数据](content/projects/lingbot-va.json) 和 [案例正文](content/projects/lingbot-va.html)。通用页面结构见 [首页](content/home.html)、[个人经历](content/profile.html) 和 [详情模板](content/case.html)。

## 构建与检查

```sh
node build.mjs
node build.mjs --check
```

构建会更新 `index.html` 与 `projects/*.html`。检查模式只读，校验页面同步、本地文件、章节链接和重复 ID。删除或更名项目时，同步清理对应的旧生成页，并检查外部简历中的引用。发布时一并提交源文件、素材和生成页。旧版首页的项目和实验锚点由页面自动转接。
