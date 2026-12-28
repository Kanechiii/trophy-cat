// The program inside Trophy Cat.app. It starts the Node.js for this Mac, which starts the game and is done at once.
#include <libgen.h>
#include <limits.h>
#include <mach-o/dyld.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

#if defined(__arm64__)
#define NODE "node-arm64"
#else
#define NODE "node-x64"
#endif

int main(void) {
  char asked[PATH_MAX], real[PATH_MAX], node[PATH_MAX], start[PATH_MAX];
  uint32_t size = sizeof asked;
  if (_NSGetExecutablePath(asked, &size) != 0 || !realpath(asked, real)) return 1;
  const char *here = dirname(real);
  if (snprintf(node, sizeof node, "%s/" NODE, here) >= (int)sizeof node) return 1;
  if (snprintf(start, sizeof start, "%s/../Resources/app/booth/icon.ts", here) >= (int)sizeof start) return 1;
  execl(node, node, start, (char *)NULL);
  perror("Trophy Cat");
  return 1;
}
