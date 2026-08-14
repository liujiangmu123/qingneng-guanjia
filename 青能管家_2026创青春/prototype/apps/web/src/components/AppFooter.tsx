import { Link } from 'react-router-dom'
import { BrandMark } from './BrandMark'

export function AppFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="footer-brand">
          <BrandMark />
          <div>
            <strong>青能管家</strong>
            <span>宿舍用电，自己看得懂。</span>
          </div>
        </div>
        <div className="footer-links" aria-label="页脚导航">
          <Link to="/student">我的用电</Link>
          <Link to="/school">楼栋工作台</Link>
          <Link to="/report">报告</Link>
          <Link to="/data">数据说明</Link>
          <Link to="/settings">设置</Link>
        </div>
        <p className="footer-note">青能管家 · 7号学生宿舍楼北楼</p>
      </div>
    </footer>
  )
}
