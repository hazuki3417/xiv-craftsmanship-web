import { Anchor, Text } from "@mantine/core"
import styles from "./applicationFooter.module.css"

export function ApplicationFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.attribution}>
        <Text component="span" size="xs" className={styles.copyright}>
          © SQUARE ENIX
        </Text>
        <Text component="span" size="xs" c="dimmed">
          非公式ファンサイト
        </Text>
      </div>
      <nav className={styles.links} aria-label="著作物・データ出典">
        <Anchor
          size="xs"
          c="inherit"
          underline="always"
          href="https://support.jp.square-enix.com/rule.php?id=5381&la=0&tag=authc"
          target="_blank"
          rel="noopener noreferrer"
        >
          著作物利用条件
        </Anchor>
        <Text component="span" size="xs" c="dimmed" aria-hidden="true">
          ·
        </Text>
        <Anchor
          size="xs"
          c="inherit"
          underline="always"
          href="https://jp.finalfantasyxiv.com/lodestone/playguide/db/"
          target="_blank"
          rel="noopener noreferrer"
        >
          データ取得元
        </Anchor>
      </nav>
    </footer>
  )
}
