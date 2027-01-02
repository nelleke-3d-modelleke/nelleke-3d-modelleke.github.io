#!/bin/sh
# Na een wijziging in maak.py of gebouwen.py: laat alle gebouwpagina's opnieuw maken (gh moet ingelogd zijn).
for r in peperbus gevangenpoort markiezenhof oude-stadhuis spuihuis ravelijn de-maagd nedalco-schoorsteen gouvernement thalia oude-station watertoren wilhelminakazerne groot-arsenaal villa-meilust dingemansfontein molen-twee-vrienden sint-catharinakapel hotel-de-draak cafe-krijnen zwijnshoofd stationsstraat-12 mariahoek provoosthuis abg lombardenstraat-34 buitenvest-78 klein-keteltje ijsfabriek; do gh workflow run pagina.yml -R nelleke-3d-modelleke/$r; done
