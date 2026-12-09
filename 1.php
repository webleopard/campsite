<?
require($_SERVER["DOCUMENT_ROOT"]."/bitrix/header.php");
$APPLICATION->SetPageProperty("description", "База отдыха «Салют»");
$APPLICATION->SetTitle("База отдыха «Салют»");
$APPLICATION->SetPageProperty("NOT_SHOW_NAV_CHAIN", "Y");
?>

<?
require($_SERVER["DOCUMENT_ROOT"].SITE_TEMPLATE_PATH."/design/index_page/index_page.php");
?>
<!-- Промо-баннер. Вставить перед </body>.
     Разметка формируется под конкретный баннер из его полей.
     Кука этого баннера: modal_banner_1, живёт 604800 сек (7 дней) и умирает сама.
     Срок можно задать и в днях: data-cookie-days="7" вместо data-cookie-ttl.
     Если ссылки нет — убрать обёртку <a>, оставить просто <img>. -->
<div class="modalBanner" hidden
     role="dialog" aria-modal="true" aria-label="Рекламный баннер" tabindex="-1"
     data-banner-id="1"
     data-close-delay="5"
     data-countdown="Y"
     data-remember-on="close"
     data-cookie-prefix="modal_banner_"
     data-cookie-days="1">

    <figure class="modalBanner__figure">
        <a class="modalBanner__link" href="/about/" target="_blank" rel="noopener noreferrer">
            <img class="modalBanner__media"
                 data-src="/upload/iblock/a0a/0vf3adm0554wqrq6i2x3wluwxnezvrru.png"
                 alt=""
                 >
        </a>
        <button class="modalBanner__close" type="button" aria-label="Закрыть баннер" disabled>
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="M2.3 2.3 13.7 13.7 M13.7 2.3 2.3 13.7"
                      stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>
            </svg>
        </button>
    </figure>
</div>
<script>
const banner = new ModalBanner(document.querySelector('.modalBanner'));
</script>
<?require($_SERVER["DOCUMENT_ROOT"]."/bitrix/footer.php");?>