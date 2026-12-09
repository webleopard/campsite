<?
require($_SERVER["DOCUMENT_ROOT"]."/bitrix/header.php");
$APPLICATION->SetPageProperty("description", "База отдыха «Салют»");
$APPLICATION->SetTitle("База отдыха «Салют»");
$APPLICATION->SetPageProperty("NOT_SHOW_NAV_CHAIN", "Y");
?>

<?$APPLICATION->IncludeComponent(
	"bitrix:news.list",
	"modalBanner",
	Array(
		"ACTIVE_DATE_FORMAT" => "d.m.Y",
		"ADD_SECTIONS_CHAIN" => "N",
		"AJAX_MODE" => "N",
		"AJAX_OPTION_ADDITIONAL" => "",
		"AJAX_OPTION_HISTORY" => "N",
		"AJAX_OPTION_JUMP" => "N",
		"AJAX_OPTION_STYLE" => "N",
		"CACHE_FILTER" => "N",
		"CACHE_GROUPS" => "Y",
		"CACHE_TIME" => "0",
		"CACHE_TYPE" => "A",
		"CHECK_DATES" => "Y",
		"DETAIL_URL" => "",
		"DISPLAY_BOTTOM_PAGER" => "N",
		"DISPLAY_DATE" => "N",
		"DISPLAY_NAME" => "Y",
		"DISPLAY_PICTURE" => "Y",
		"DISPLAY_PREVIEW_TEXT" => "Y",
		"DISPLAY_TOP_PAGER" => "N",
		"FIELD_CODE" => array("", ""),
		"FILTER_NAME" => "",
		"HIDE_LINK_WHEN_NO_DETAIL" => "N",
		"IBLOCK_ID" => "19",
		"IBLOCK_TYPE" => "banner_s1",
		"INCLUDE_IBLOCK_INTO_CHAIN" => "N",
		"INCLUDE_SUBSECTIONS" => "Y",
		"MESSAGE_404" => "",
		"NEWS_COUNT" => "1",
		"PAGER_BASE_LINK_ENABLE" => "N",
		"PAGER_DESC_NUMBERING" => "N",
		"PAGER_DESC_NUMBERING_CACHE_TIME" => "36000",
		"PAGER_SHOW_ALL" => "N",
		"PAGER_SHOW_ALWAYS" => "N",
		"PAGER_TEMPLATE" => ".default",
		"PAGER_TITLE" => "Новости",
		"PARENT_SECTION" => "",
		"PARENT_SECTION_CODE" => "",
		"PREVIEW_TRUNCATE_LEN" => "",
		"PROPERTY_CODE" => array("", ""),
		"SET_BROWSER_TITLE" => "N",
		"SET_LAST_MODIFIED" => "N",
		"SET_META_DESCRIPTION" => "N",
		"SET_META_KEYWORDS" => "N",
		"SET_STATUS_404" => "N",
		"SET_TITLE" => "N",
		"SHOW_404" => "N",
		"SORT_BY1" => "RAND",
		"SORT_BY2" => "RAND",
		"SORT_ORDER1" => "RAND",
		"SORT_ORDER2" => "RAND",
		"STRICT_SECTION_CHECK" => "N"
	)
);?>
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