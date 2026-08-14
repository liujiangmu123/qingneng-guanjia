import { chromium } from 'playwright'

import { mkdir } from 'node:fs/promises'

const base = 'http://127.0.0.1:4173'

async function clickRole(page, label) {
  await page.getByRole('button', { name: new RegExp(label) }).first().click()
}

async function selectScenario(page, name) {
  await page.locator('select').first().selectOption({ label: name })
  await page.waitForTimeout(400)
}

async function main() {
  await mkdir('shots', { recursive: true })
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
  })
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } })
  const log = []
  const fail = (msg) => {
    log.push(`FAIL ${msg}`)
    throw new Error(msg)
  }
  const ok = (msg) => log.push(`OK   ${msg}`)

  await page.goto(`${base}/welcome`, { waitUntil: 'networkidle' })
  const welcome = await page.locator('body').innerText()
  if (!welcome.includes('2026')) fail('welcome missing demo year')
  if (!welcome.includes('36')) fail('welcome missing sample size')
  await page.screenshot({ path: 'shots/01-welcome.png', fullPage: true })
  ok('welcome shows 2026 sample copy')

  await clickRole(page, '住宿学生')
  await page.waitForURL('**/student')
  await page.waitForTimeout(500)
  const student = await page.locator('body').innerText()
  if (!student.includes('7N-S14')) fail(`student missing 7N-S14: ${student.slice(0, 200)}`)
  if (!student.includes('2026 年 3 月 18 日') && !student.includes('2026-03-18')) {
    fail('student missing demo date')
  }
  if (!student.includes('22:45')) fail('student missing update time')
  if (!student.includes('23:00')) fail('student missing cutoff')
  if (student.includes('余额') || student.includes('电费')) fail('student still mentions money')
  await page.screenshot({ path: 'shots/02-student-normal.png', fullPage: true })
  ok('student normal day shows 7N-S14 and demo clock')

  await selectScenario(page, '晚自习离寝未关灯')
  const study = await page.locator('body').innerText()
  if (!study.includes('晚自习')) fail('study-light scenario not applied')
  if (!study.includes('2026 年 3 月 17 日') && !study.includes('3 月 17')) {
    fail('study-light date did not switch')
  }
  await page.screenshot({ path: 'shots/03-student-study-light.png', fullPage: true })
  ok('study-light switches date and copy')

  await selectScenario(page, '晚间持续高负荷')
  const high = await page.locator('body').innerText()
  if (!high.includes('7N-S26')) fail('evening-high did not switch dorm')
  await page.screenshot({ path: 'shots/04-student-evening-high.png', fullPage: true })
  ok('evening-high shows 7N-S26')

  await selectScenario(page, '瞬时高负荷并断电待核查')
  const surge = await page.locator('body').innerText()
  if (!surge.includes('7N-S08')) fail('surge did not switch dorm')
  if (!surge.includes('3 月 20')) fail('surge date did not switch')
  await page.screenshot({ path: 'shots/05-student-surge.png', fullPage: true })
  ok('surge shows 7N-S08 on March 20')

  await page.goto(`${base}/notifications`, { waitUntil: 'networkidle' })
  const notes = await page.locator('body').innerText()
  if (!notes.includes('2026-03-20') && !notes.includes('3 月 20')) {
    fail('notifications not using demo clock')
  }
  await page.screenshot({ path: 'shots/06-notifications.png', fullPage: true })
  ok('notifications use demo clock')

  await page.goto(`${base}/report`, { waitUntil: 'networkidle' })
  const report = await page.locator('body').innerText()
  if (report.includes('确定性仿真')) fail('report still says 确定性仿真')
  if (!report.includes('自身基线')) fail('report missing 自身基线')
  await page.screenshot({ path: 'shots/07-report.png', fullPage: true })
  ok('report uses self baseline')

  await page.goto(`${base}/data`, { waitUntil: 'networkidle' })
  const data = await page.locator('body').innerText()
  if (!data.includes('36 间') && !data.includes('36间')) fail('data page missing sample')
  if (!data.includes('23:00')) fail('data page missing cutoff')
  await page.screenshot({ path: 'shots/08-data.png', fullPage: true })
  ok('data page states sample boundary')

  await page.goto(`${base}/welcome`, { waitUntil: 'networkidle' })
  await clickRole(page, '后勤管理员')
  await page.waitForURL('**/school')
  await page.waitForTimeout(500)
  const school = await page.locator('body').innerText()
  if (!school.includes('36')) fail('school missing 36-room sample')
  if (school.includes('单位面积')) fail('school still shows intensity')
  if (!school.includes('寝均用电')) fail('school missing avg dorm metric')
  if (!school.includes('99.9')) fail('school missing completeness')
  await page.screenshot({ path: 'shots/09-school.png', fullPage: true })
  ok('school is a light campus desk, not intensity dashboard')

  const options = await page.locator('select option').allTextContents()
  if (!options.some((item) => item.includes('数据质量'))) fail('manager missing data-quality scenario')
  await selectScenario(page, '数据质量异常')
  const quality = await page.locator('body').innerText()
  if (!quality.includes('跳变') && !quality.includes('质量')) fail('data-quality not visible')
  await page.screenshot({ path: 'shots/10-school-quality.png', fullPage: true })
  ok('manager can open data-quality scene')

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${base}/welcome`, { waitUntil: 'networkidle' })
  await clickRole(page, '住宿学生')
  await page.waitForTimeout(400)
  await page.screenshot({ path: 'shots/11-student-mobile.png', fullPage: true })
  ok('mobile student page rendered')

  await browser.close()
  console.log(log.join('\n'))
  console.log('ALL CHECKS PASSED')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
