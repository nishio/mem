module.exports = {
  async rewrites() {
    return [
      {
        // Exclude these only as a whole path segment. Matching is
        // case-insensitive, so a bare prefix also excluded page titles such as
        // "Engineer's way of creating knowledge" (en) and "Java" (ja).
        source: '/:page((?!(?:_next|assets|en|ja|legacy|dashboard|favicon\\.ico|robots\\.txt|sitemap\\.xml)(?:/|$)).*)',
        destination: '/legacy/:page',
      },
    ];
  },
};
