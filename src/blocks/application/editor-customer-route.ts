export function routeIssue(value: string) {
  if (value.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
    return "Use up to 64 lowercase letters or digits, with single hyphens between words.";
  }
}
