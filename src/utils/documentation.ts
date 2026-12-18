const markdownFiles = import.meta.glob<string>('../../docs/**/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
})

export const documentationFiles = Object.entries(markdownFiles)
  .map(([sourcePath, content]) => {
    const relativePath = sourcePath.replace(/^\.\.\/\.\.\/docs\//, '')
    const slug = relativePath
      .replace(/\.md$/i, '')
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/')
    const fileName = relativePath.split('/').pop() ?? relativePath
    const title = content.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? fileName.replace(/\.md$/i, '')

    return { slug, fileName, title, content }
  })
  .sort((a, b) => a.slug.localeCompare(b.slug))
