// What the tests of Brew's own interface share.
/** Brew: the window for saving and opening, with everything under its "More". */
export async function saveWindow(page) {
  const save = page.getByRole('complementary', { name: /^(Save and open|Open)$/ });
  if (!(await save.count())) {
    const welcome = page.getByRole('button', { name: /Open project/ }), menu = page.getByRole('button', { name: 'Menu', exact: true });
    await welcome.or(menu).first().waitFor({ timeout: 30000 });
    if (await welcome.count()) await welcome.click();
    else {
      if (!(await page.locator('.project-menu').count())) await menu.click();
      await page.locator('.project-menu').getByRole('button', { name: /^Save and open/ }).click();
    }
    await save.waitFor();
  }
  if (!(await save.locator('.lab-ofc').isVisible())) await save.locator('summary', { hasText: 'More' }).click();
  return save;
}
/** Opens a published game by its address, as anybody would. */
export async function openPublished(page, address) {
  const save = await saveWindow(page);
  await save.locator('.lab-ofc input').fill(address);
  await save.locator('.lab-ofc-row button').click();
  await save.locator('.lab-ofc-info, .lab-ofc-error').first().waitFor({ timeout: 60000 });
  if (await save.locator('.lab-ofc-error').count()) throw new Error(await save.locator('.lab-ofc-error').innerText());
  return save;
}
