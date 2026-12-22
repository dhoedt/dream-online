import { createAssetUrlFilter } from "./config/asset-url.js";
import { groupStepsByExam, loadExams, stepNavigation } from "./config/exams.js";
import { createIconShortcode } from "./config/icon.js";
import { STEP_TAGS, pageKindOf } from "./config/page-kinds.js";

const INPUT_DIR = "site";

// Files with these extensions are copied as they are, keeping their path under site/.
const PASSTHROUGH_EXTENSIONS = "{css,js,png,jpg,svg,webp,ico,csv,json}";

export default function (eleventyConfig) {
  // Any folder in site/ except top-level _-prefixed ones (_includes, _data).
  eleventyConfig.addPassthroughCopy(
    `${INPUT_DIR}/{,!(_)*/**/}*.${PASSTHROUGH_EXTENSIONS}`,
  );

  // Flashcard CSV files are read by a data file, not as templates: rebuild when they change.
  eleventyConfig.addWatchTarget(`${INPUT_DIR}/_flashcards/`);

  eleventyConfig.addFilter("asset_url", createAssetUrlFilter(INPUT_DIR));
  eleventyConfig.addShortcode("icon", createIconShortcode(`${INPUT_DIR}/_includes/icons`));

  // A page with `enabled: false` is neither listed nor published.
  eleventyConfig.addPreprocessor("disabled-pages", "njk", (data) =>
    data.enabled === false ? false : undefined,
  );

  // The exams, each with its subjects and their lessons and exercises.
  eleventyConfig.addCollection("exams", (collectionApi) =>
    groupStepsByExam(
      loadExams(`${INPUT_DIR}/_flashcards`).exams,
      STEP_TAGS.flatMap((tag) => collectionApi.getFilteredByTag(tag)),
    ),
  );
  eleventyConfig.addFilter("step_navigation", stepNavigation);
  eleventyConfig.addFilter("page_kind", (tags) => pageKindOf({ tags }));
  eleventyConfig.addFilter("is_published", (url, pages) => pages.some((page) => page.url === url));
}

export const config = {
  templateFormats: ["njk"],
  dir: {
    input: INPUT_DIR,
    includes: "_includes",
    data: "_data",
    output: "dist",
  },
};
