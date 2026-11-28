import { config, collection, singleton, fields } from '@keystatic/core';

// Images are stored next to the rest of the site's assets and referenced
// relative to the YAML file, which is what Astro's image() schema expects.
const image = (label: string, dir: string) =>
  fields.image({ label, directory: `src/assets/${dir}`, publicPath: `../../assets/${dir}/` });

const width = fields.select({
  label: 'Width',
  options: [
    { label: 'Half (sits beside text)', value: 'half' },
    { label: 'Full width', value: 'full' },
  ],
  defaultValue: 'full',
});

export default config({
  storage: { kind: 'local' },
  ui: {
    brand: { name: 'Szymon Dawidowski' },
    navigation: { Pages: ['home', 'work'], Content: ['projects', 'art'] },
  },
  singletons: {
    home: singleton({
      label: 'Hello page',
      path: 'src/content/site/home',
      format: { data: 'yaml' },
      schema: {
        name: fields.text({ label: 'Name' }),
        greeting: fields.text({ label: 'Greeting', defaultValue: 'Hello!' }),
        intro: fields.text({ label: 'Intro', multiline: true }),
        portrait: image('Portrait', 'site'),
        links: fields.array(
          fields.object({
            label: fields.text({ label: 'Label' }),
            url: fields.url({ label: 'URL' }),
            icon: fields.select({
              label: 'Icon',
              options: [
                { label: 'GitHub', value: 'github' },
                { label: 'LinkedIn', value: 'linkedin' },
                { label: 'Instagram', value: 'instagram' },
              ],
              defaultValue: 'github',
            }),
          }),
          { label: 'Social links', itemLabel: (p) => p.fields.label.value },
        ),
      },
    }),
    work: singleton({
      label: 'Work',
      path: 'src/content/site/work',
      format: { data: 'yaml' },
      schema: {
        intro: fields.text({ label: 'Intro', multiline: true }),
        jobs: fields.array(
          fields.object({
            employer: fields.text({ label: 'Employer' }),
            roles: fields.array(
              fields.object({
                title: fields.text({ label: 'Job title' }),
                period: fields.text({ label: 'Period', description: 'For example: Mar 2023 - Nov 2025' }),
                achievements: fields.array(fields.text({ label: 'Achievement', multiline: true }), {
                  label: 'Achievements',
                  itemLabel: (p) => p.value,
                }),
                clientProjects: fields.array(
                  fields.object({
                    label: fields.text({ label: 'Name' }),
                    link: fields.url({ label: 'Link' }),
                    image: image('Image', 'work'),
                  }),
                  { label: 'Client projects', itemLabel: (p) => p.fields.label.value },
                ),
              }),
              { label: 'Roles', itemLabel: (p) => p.fields.title.value },
            ),
          }),
          { label: 'Jobs', itemLabel: (p) => p.fields.employer.value },
        ),
      },
    }),
  },
  collections: {
    art: collection({
      label: 'Art',
      path: 'src/content/art/*',
      slugField: 'title',
      format: { data: 'yaml' },
      columns: ['title', 'order'],
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        order: fields.integer({ label: 'Order', description: 'Lower numbers show first', defaultValue: 500 }),
        image: image('Drawing', 'art'),
      },
    }),
    projects: collection({
      label: 'Projects',
      path: 'src/content/projects/*',
      slugField: 'title',
      format: { data: 'yaml' },
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        year: fields.integer({ label: 'Year' }),
        summary: fields.text({ label: 'Summary', description: 'Shown on the Projects panel', multiline: true }),
        listImage: image('Projects panel image', 'projects'),
        heroImages: fields.array(
          fields.object({ image: image('Image', 'projects'), alt: fields.text({ label: 'Description for screen readers' }) }),
          { label: 'Hero images', itemLabel: (p) => p.fields.alt.value },
        ),
        purposeLead: fields.text({ label: 'Purpose (opening line)', multiline: true }),
        purposeBody: fields.text({ label: 'Purpose (more detail)', multiline: true }),
        learned: fields.array(fields.text({ label: 'Item' }), { label: 'What I learned', itemLabel: (p) => p.value }),
        chapters: fields.array(
          fields.object({
            title: fields.text({ label: 'Chapter title' }),
            accent: fields.select({
              label: 'Title shadow colour',
              options: [
                { label: 'Pink', value: 'pink' },
                { label: 'Yellow', value: 'yellow' },
                { label: 'Blue', value: 'blue' },
              ],
              defaultValue: 'pink',
            }),
            blocks: fields.blocks(
              {
                text: {
                  label: 'Paragraph',
                  itemLabel: (p) => p.fields.body.value.slice(0, 60),
                  schema: fields.object({ body: fields.text({ label: 'Text', multiline: true }) }),
                },
                image: {
                  label: 'Image',
                  itemLabel: (p) => p.fields.alt.value || 'Image',
                  schema: fields.object({
                    image: image('Image', 'projects'),
                    alt: fields.text({ label: 'Description for screen readers' }),
                    width,
                  }),
                },
                figma: {
                  label: 'Figma embed',
                  itemLabel: (p) => p.fields.label.value || 'Figma',
                  schema: fields.object({
                    label: fields.text({ label: 'Label' }),
                    url: fields.url({ label: 'Embed URL', description: 'From Share > Embed in Figma' }),
                    width,
                  }),
                },
                claude: {
                  label: 'Claude artifact',
                  itemLabel: (p) => p.fields.label.value || 'Claude artifact',
                  schema: fields.object({
                    label: fields.text({ label: 'Label', description: 'Shown in the "Open … in Claude" link' }),
                    embed: fields.text({
                      label: 'Embed code or link',
                      description:
                        'Publish the artifact in Claude, click "Get embed code" and paste it here (the link alone works too). Add this site\'s address to the artifact\'s allowed domains.',
                      multiline: true,
                    }),
                    height: fields.integer({ label: 'Height (px)', defaultValue: 600 }),
                    width,
                    previews: fields.array(
                      fields.object({
                        image: image('Image', 'projects'),
                        caption: fields.text({ label: 'Caption' }),
                      }),
                      {
                        label: 'Preview images',
                        description:
                          "Shown instead of a live embed when Claude can't embed the artifact (for example a design canvas), above a link to it.",
                        itemLabel: (p) => p.fields.caption.value || 'Preview',
                      },
                    ),
                  }),
                },
                palette: {
                  label: 'Colour palette',
                  itemLabel: () => 'Colour palette',
                  schema: fields.object({
                    colors: fields.array(
                      fields.object({ name: fields.text({ label: 'Name' }), hex: fields.text({ label: 'Hex', defaultValue: '#' }) }),
                      { label: 'Colours', itemLabel: (p) => `${p.fields.name.value} ${p.fields.hex.value}` },
                    ),
                  }),
                },
                github: {
                  label: 'GitHub code browser',
                  itemLabel: (p) => `${p.fields.owner.value}/${p.fields.repo.value}`,
                  schema: fields.object({
                    owner: fields.text({ label: 'Owner' }),
                    repo: fields.text({ label: 'Repository' }),
                    ref: fields.text({ label: 'Branch, tag or commit', defaultValue: 'main' }),
                    include: fields.array(fields.text({ label: 'Path' }), {
                      label: 'Folders and files to show',
                      itemLabel: (p) => p.value,
                    }),
                  }),
                },
              },
              { label: 'Content' },
            ),
          }),
          { label: 'Chapters', itemLabel: (p) => p.fields.title.value },
        ),
      },
    }),
  },
});
