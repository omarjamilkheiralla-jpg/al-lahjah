import { WojtekVideo, WojtekThumb, WJ_TOTAL, FPS as WJ_FPS } from "./wojtek/WojtekVideo";
import { StubbsVideo, StubbsThumb, ST_TOTAL, FPS as ST_FPS } from "./stubbs/StubbsVideo";
import { CatTest } from "./stubbs/CatTest";
import { ElephantTest } from "./elephant/ElephantTest";
import { ElephantVideo, ElephantThumb, ST_TOTAL as EL_TOTAL, FPS as EL_FPS } from "./elephant/ElephantVideo";
import { BearTest } from "./wojtek/BearTest";
import { MincemeatVideo, MincemeatThumb, MM_TOTAL, FPS as MM_FPS } from "./mincemeat/MincemeatVideo";
import { SvalbardVideo, SvalbardThumb, SV_TOTAL, FPS as SV_FPS } from "./svalbard/SvalbardVideo";
import { Showcase } from "./showcase/Showcase";
import { RickSheet, RickClose } from "./rick/RickSheet";
import { Composition } from "remotion";
import { Main, mainSchemaDefaults } from "./Main";
import { HotelHook } from "./hotel/HotelHook";
import { Full, TOTAL } from "./full/Full";
import { Avatar } from "./full/Avatar";
import { RatsFull, RATS_TOTAL, FPS as RATS_FPS } from "./rats/RatsFull";
import { AntiFull, ANTI_TOTAL, FPS as ANTI_FPS } from "./anti/AntiFull";
import { Thumb } from "./rats/Thumb";
import { EmuFull, EMU_TOTAL, FPS as EMU_FPS } from "./emu/EmuFull";
import { TownFull, TOWN_TOTAL, FPS as TOWN_FPS } from "./town/TownFull";
import { Juliane, JUL_TOTAL, FPS as JUL_FPS } from "./jungle/Juliane";
import { TownThumb, TownThumb2 } from "./town/Thumb";
import { Style2Sample, STYLE2_TOTAL, FPS as S2_FPS } from "./style2/Style2Sample";

import { Style3Sample, S3_TOTAL, FPS as S3_FPS } from "./style3/Style3Sample";

import { CharTest } from "./style3/CharTest";

import { Style4Sample, S4_TOTAL, FPS as S4_FPS } from "./style4/Style4Sample";

import { Style4Full, S4F_TOTAL, FPS as S4F_FPS } from "./style4/full/Style4Full";

import { Style4Walk, S4W_TOTAL, FPS as S4W_FPS } from "./style4/walk/Style4Walk";

import { Centralia, CENT_TOTAL, FPS as CENT_FPS } from "./mg/Centralia";

import { BearSaloon, BEAR_TOTAL, FPS as BEAR_FPS } from "./mg/BearSaloon";

import { Banner } from "./full/Banner";

import { CharSheet } from "./full/CharSheet";

import { Counter, CounterHero } from "./full/Counter";

import { FaceTest } from "./full/FaceTest";

import { StationVideo, StationThumb, STATION_TOTAL, FPS as STATION_FPS } from "./japan/StationVideo";
import { ToonPreview } from "./japan/Preview";
import { BibleFaces, BibleHair, BibleOutfits } from "./bible/Sheets";
import { ChannelPfp } from "./japan/Pfp";
import { ChannelLogo } from "./japan/Logo";
import { PriceVideo, PriceThumb, PRICE_TOTAL, FPS as PRICE_FPS } from "./price/PriceVideo";
import { StoreVideo, StoreThumb, STORE_TOTAL, FPS as STORE_FPS } from "./store/StoreVideo";
import { Molasses, MolassesThumb, MOLASSES_TOTAL, FPS as MOL_FPS } from "./molasses/Molasses";
import { LotteryVideo, LotteryThumb, LOTTERY_TOTAL, FPS as LOT_FPS } from "./lottery/LotteryVideo";
import { TamaVideo, TamaThumb, TAMA_TOTAL, FPS as TAMA_FPS } from "./tama/TamaVideo";
import { StormVideo, StormThumb, STORM_TOTAL, FPS as STORM_FPS } from "./storm/StormVideo";
import { RailVideo, RailThumb, RAIL_TOTAL, FPS as RAIL_FPS } from "./rail/RailVideo";
import { JarVideo, JarThumb, JAR_TOTAL, FPS as JAR_FPS } from "./jar/JarVideo";
import { Eiffel, EiffelThumb, EIFFEL_TOTAL, FPS as EIF_FPS } from "./eiffel/Eiffel";

export const FPS = 30;

export const Root: React.FC = () => {
  return (
    <>
      <Composition
        id="Main"
        component={Main}
        durationInFrames={FPS * 8}
        fps={FPS}
        width={1920}
        height={1080}
        defaultProps={mainSchemaDefaults}
      />
      <Composition id="Avatar" component={Avatar} durationInFrames={1} fps={30} width={800} height={800} defaultProps={{ variant: "head" as "head" | "screw" }} />
      <Composition id="AvatarHi" component={Avatar} durationInFrames={1} fps={30} width={1600} height={1600} defaultProps={{ variant: "clean" as "head" | "screw" | "clean", size: 1600 }} />
      <Composition id="Rats" component={RatsFull} durationInFrames={Math.ceil(RATS_TOTAL * RATS_FPS)} fps={RATS_FPS} width={1080} height={1920} defaultProps={{ captions: true, audio: true }} />
      <Composition id="Anti" component={AntiFull} durationInFrames={Math.ceil(ANTI_TOTAL * ANTI_FPS)} fps={ANTI_FPS} width={1080} height={1920} defaultProps={{ captions: true, audio: true }} />
      <Composition id="ThumbRatsV" component={Thumb} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{ w: 1080, h: 1920 }} />
      <Composition id="ThumbRatsH" component={Thumb} durationInFrames={1} fps={30} width={1280} height={720} defaultProps={{ w: 1280, h: 720 }} />
      <Composition id="Style2Sample" component={Style2Sample} durationInFrames={Math.ceil(STYLE2_TOTAL * S2_FPS)} fps={S2_FPS} width={1080} height={1920} defaultProps={{ audio: true }} />
      <Composition id="Style3Sample" component={Style3Sample} durationInFrames={Math.ceil(S3_TOTAL * S3_FPS)} fps={S3_FPS} width={1080} height={1920} defaultProps={{ audio: true }} />
      <Composition id="CharTest" component={CharTest} durationInFrames={2} fps={30} width={1080} height={1920} defaultProps={{ mode: "all" }} />
      <Composition id="Centralia" component={Centralia} durationInFrames={Math.ceil(CENT_TOTAL * CENT_FPS)} fps={CENT_FPS} width={1080} height={1920} defaultProps={{ audio: true }} />
      <Composition id="BearSaloon" component={BearSaloon} durationInFrames={Math.ceil(BEAR_TOTAL * BEAR_FPS)} fps={BEAR_FPS} width={1080} height={1920} defaultProps={{ audio: true }} />
      <Composition id="Style4Walk" component={Style4Walk} durationInFrames={Math.ceil(S4W_TOTAL * S4W_FPS)} fps={S4W_FPS} width={1080} height={1920} defaultProps={{ audio: true }} />
      <Composition id="Style4Full" component={Style4Full} durationInFrames={Math.ceil(S4F_TOTAL * S4F_FPS)} fps={S4F_FPS} width={1080} height={1920} defaultProps={{ audio: true }} />
      <Composition id="Style4Sample" component={Style4Sample} durationInFrames={Math.ceil(S4_TOTAL * S4_FPS)} fps={S4_FPS} width={1080} height={1920} defaultProps={{ audio: true }} />
      <Composition id="Banner" component={Banner} durationInFrames={1} fps={30} width={2048} height={1152} />
      <Composition id="SvalbardVideo" component={SvalbardVideo} durationInFrames={Math.ceil(SV_TOTAL * SV_FPS)} fps={SV_FPS} width={1080} height={1920} />
      <Composition id="WojtekVideo" component={WojtekVideo} durationInFrames={Math.ceil(WJ_TOTAL * WJ_FPS)} fps={WJ_FPS} width={1080} height={1920} />
      <Composition id="WojtekThumb" component={WojtekThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="StubbsVideo" component={StubbsVideo} durationInFrames={Math.ceil(ST_TOTAL * ST_FPS)} fps={ST_FPS} width={1080} height={1920} />
      <Composition id="ElephantVideo" component={ElephantVideo} durationInFrames={Math.ceil(EL_TOTAL * EL_FPS)} fps={EL_FPS} width={1080} height={1920} />
      <Composition id="ElephantThumb" component={ElephantThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="StubbsThumb" component={StubbsThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="ElephantTest" component={ElephantTest} durationInFrames={2} fps={30} width={1800} height={600} defaultProps={{ debug: true, view: "side" }} />
      <Composition id="CatTest" component={CatTest} durationInFrames={2} fps={30} width={1600} height={500} defaultProps={{ view: "side" }} />
      <Composition id="BearTest" component={BearTest} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="MincemeatVideo" component={MincemeatVideo} durationInFrames={Math.ceil(MM_TOTAL * MM_FPS)} fps={MM_FPS} width={1080} height={1920} />
      <Composition id="MincemeatThumb" component={MincemeatThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="SvalbardThumb" component={SvalbardThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="Showcase" component={Showcase} durationInFrames={2} fps={30} width={1080} height={1920} defaultProps={{ scene: "office" }} />
      <Composition id="RickSheet" component={RickSheet} durationInFrames={2} fps={30} width={1500} height={1500} />
      <Composition id="RickClose" component={RickClose} durationInFrames={2} fps={30} width={1080} height={1080} defaultProps={{ look: "ray", expr: "deadpan" }} />
      <Composition id="CharSheet" component={CharSheet} durationInFrames={2} fps={30} width={1080} height={1920} defaultProps={{ only: "" }} />
      <Composition id="Counter" component={Counter} durationInFrames={2} fps={30} width={1080} height={1920} defaultProps={{ look: "kyle", expr: "deadpan", shot: "close" }} />
      <Composition id="Eiffel" component={Eiffel} durationInFrames={Math.ceil(EIFFEL_TOTAL * EIF_FPS)} fps={EIF_FPS} width={1080} height={1920} />
      <Composition id="EiffelThumb" component={EiffelThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="Molasses" component={Molasses} durationInFrames={Math.ceil(MOLASSES_TOTAL * MOL_FPS)} fps={MOL_FPS} width={1080} height={1920} />
      <Composition id="MolassesThumb" component={MolassesThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="FaceTest" component={FaceTest} durationInFrames={2} fps={30} width={1500} height={1500} defaultProps={{ look: "kyle", from: 0, big: false }} />
      <Composition id="FaceTestBig" component={FaceTest} durationInFrames={2} fps={30} width={1500} height={1000} defaultProps={{ look: "kyle", from: 0, big: true }} />
      <Composition id="StoreVideo" component={StoreVideo} durationInFrames={Math.ceil(STORE_TOTAL * STORE_FPS)} fps={STORE_FPS} width={1080} height={1920} />
      <Composition id="LotteryVideo" component={LotteryVideo} durationInFrames={Math.ceil(LOTTERY_TOTAL * LOT_FPS)} fps={LOT_FPS} width={1080} height={1920} />
      <Composition id="LotteryThumb" component={LotteryThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="TamaVideo" component={TamaVideo} durationInFrames={Math.ceil(TAMA_TOTAL * TAMA_FPS)} fps={TAMA_FPS} width={1080} height={1920} />
      <Composition id="TamaThumb" component={TamaThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="JarVideo" component={JarVideo} durationInFrames={Math.ceil(JAR_TOTAL * JAR_FPS)} fps={JAR_FPS} width={1080} height={1920} />
      <Composition id="JarThumb" component={JarThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="RailVideo" component={RailVideo} durationInFrames={Math.ceil(RAIL_TOTAL * RAIL_FPS)} fps={RAIL_FPS} width={1080} height={1920} />
      <Composition id="RailThumb" component={RailThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="StormVideo" component={StormVideo} durationInFrames={Math.ceil(STORM_TOTAL * STORM_FPS)} fps={STORM_FPS} width={1080} height={1920} />
      <Composition id="StormThumb" component={StormThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="StoreThumb" component={StoreThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="PriceVideo" component={PriceVideo} durationInFrames={Math.ceil(PRICE_TOTAL * PRICE_FPS)} fps={PRICE_FPS} width={1080} height={1920} />
      <Composition id="StationVideo" component={StationVideo} durationInFrames={Math.ceil(STATION_TOTAL * STATION_FPS)} fps={STATION_FPS} width={1080} height={1920} />
      <Composition id="StationThumb" component={StationThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="BibleFaces" component={BibleFaces} durationInFrames={2} fps={30} width={1800} height={1500} />
      <Composition id="BibleHair" component={BibleHair} durationInFrames={2} fps={30} width={1600} height={1500} />
      <Composition id="BibleOutfits" component={BibleOutfits} durationInFrames={2} fps={30} width={1600} height={1500} />
      <Composition id="ToonPreview" component={ToonPreview} durationInFrames={2} fps={30} width={1600} height={1500} />
      <Composition id="ChannelPfp" component={ChannelPfp} durationInFrames={2} fps={30} width={1080} height={1080} />
      <Composition id="ChannelLogo" component={ChannelLogo} durationInFrames={2} fps={30} width={1080} height={1080} />
      <Composition id="PriceThumb" component={PriceThumb} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="CounterHero" component={CounterHero} durationInFrames={150} fps={30} width={1080} height={1920} defaultProps={{ look: "kyle" }} />
      <Composition id="TownThumb2" component={TownThumb2} durationInFrames={2} fps={30} width={1920} height={1080} />
      <Composition id="TownThumb" component={TownThumb} durationInFrames={2} fps={30} width={1920} height={1080} />
      <Composition id="Juliane" component={Juliane} durationInFrames={Math.ceil(JUL_TOTAL * JUL_FPS)} fps={JUL_FPS} width={1920} height={1080} defaultProps={{ captions: true, audio: true }} />
      <Composition id="JulianeVertical" component={Juliane} durationInFrames={Math.ceil(JUL_TOTAL * JUL_FPS)} fps={JUL_FPS} width={1080} height={1920} defaultProps={{ captions: true, audio: true, vertical: true }} />
      <Composition id="Town" component={TownFull} durationInFrames={Math.ceil(TOWN_TOTAL * TOWN_FPS)} fps={TOWN_FPS} width={1920} height={1080} defaultProps={{ captions: true, audio: true }} />
      <Composition id="Emu" component={EmuFull} durationInFrames={Math.ceil(EMU_TOTAL * EMU_FPS)} fps={EMU_FPS} width={1080} height={1920} defaultProps={{ captions: true, audio: true }} />
      {/* the full video: "How Chicago Lifted Itself" */}
      <Composition id="Full" component={Full} durationInFrames={Math.ceil(TOTAL * FPS)} fps={FPS} width={1080} height={1920} defaultProps={{ captions: true, audio: true }} />
      {/* 5-second hook sample: vertical 9:16 */}
      <Composition
        id="HotelHook"
        component={HotelHook}
        durationInFrames={FPS * 5}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={{ captions: true, audio: true }}
      />
    </>
  );
};
