// Construiește „Cocktail Philosophy Mac.app” în mac/out/ (vezi README.md)
(async () => {
  const { packager } = await import("@electron/packager");
  console.log(await packager({ dir: "app", out: "out", overwrite: true, platform: "darwin", arch: "arm64", electronVersion: "45.8.2",
    name: "Cocktail Philosophy Mac", appBundleId: "ro.cocktailphilosophy.mac", icon: "icon.icns", asar: true,
    appCategoryType: "public.app-category.business", appCopyright: "Cocktail Philosophy", darwinDarkModeSupport: true, prune: false }));
})();
