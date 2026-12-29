update public.banners set imagem_mobile_url = replace(imagem_url, '.webp', '-m.webp') where imagem_url like '/images/banner-%' and imagem_mobile_url is null;
