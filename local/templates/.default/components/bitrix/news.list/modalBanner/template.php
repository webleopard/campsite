<?if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED!==true)die();
/** @var array $arParams */
/** @var array $arResult */
/** @global CMain $APPLICATION */
/** @global CUser $USER */
/** @global CDatabase $DB */
/** @var CBitrixComponentTemplate $this */
/** @var string $templateName */
/** @var string $templateFile */
/** @var string $templateFolder */
/** @var string $componentPath */
/** @var CBitrixComponent $component */
$this->setFrameMode(true);
if(empty($arResult["ITEMS"]))return;
/*
Промо-баннер. Вставить перед </body>.
     Разметка формируется под конкретный баннер из его полей.
     Кука этого баннера: modal_banner_1, живёт 604800 сек (7 дней) и умирает сама.
     Срок можно задать и в днях: data-cookie-days="7" вместо data-cookie-ttl.
     Если ссылки нет — убрать обёртку <a>, оставить просто <img>.
*/
?>
<?foreach($arResult["ITEMS"] as $arItem):?>
<?
$this->AddEditAction($arItem['ID'], $arItem['EDIT_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_EDIT"));
$this->AddDeleteAction($arItem['ID'], $arItem['DELETE_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_DELETE"), array("CONFIRM" => GetMessage('CT_BNL_ELEMENT_DELETE_CONFIRM')));
?>
<div class="modalBanner" hidden
     role="dialog" aria-modal="true" aria-label="Промо баннер" tabindex="-1"
     data-banner-id="<?=$arItem['ID']?>"
     data-close-delay="5"
     data-countdown="Y"
     data-remember-on="close"
     data-cookie-prefix="modal_banner_session_"
     data-cookie-days="0">

    <figure class="modalBanner__figure">
        <?if(!empty($arItem["DISPLAY_PROPERTIES"]['LINK'])):?><a class="modalBanner__link" href="<?=$arItem["DISPLAY_PROPERTIES"]['LINK']['VALUE']?>" <?/*target="_blank"*/?> rel="noopener noreferrer"><?endif?>
            <img class="modalBanner__media"
                 data-src="<?=$arItem["PREVIEW_PICTURE"]["SRC"]?>"
                 alt=""
                 id="<?=$this->GetEditAreaId($arItem['ID']);?>"
                 >
        <?if(!empty($arItem["DISPLAY_PROPERTIES"]['LINK'])):?></a><?endif?>
        <button class="modalBanner__close" type="button" aria-label="Закрыть баннер" disabled>
            <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="M2.3 2.3 13.7 13.7 M13.7 2.3 2.3 13.7"
                      stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>
            </svg>
        </button>
    </figure>
</div>
<?endforeach;?>