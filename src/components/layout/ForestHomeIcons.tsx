import circle from "@/assets/forest-figma/imgEllipse266.svg";
import star from "@/assets/forest-figma/imgLine50.svg";
import head from "@/assets/forest-figma/imgEllipse33.svg";
import shoulders from "@/assets/forest-figma/imgRectangle2.svg";
import folder from "@/assets/forest-figma/imgVector.svg";
import folderLine from "@/assets/forest-figma/imgLine.svg";
import pet from "@/assets/forest-figma/imgPause.svg";
import calendarLine from "@/assets/forest-figma/imgLine1.svg";
import calendarPin from "@/assets/forest-figma/imgLine2.svg";
import calendarRow from "@/assets/forest-figma/imgGroup218.svg";
import calendarRow2 from "@/assets/forest-figma/imgGroup219.svg";

export function ForestBrandMark() {
  return <span className="forest-brand-mark" aria-hidden="true">
    <img src={circle} alt="" /><img src={star} alt="" />
  </span>;
}

export function ForestHomeIcon({ id }: { id: string }) {
  return <span className="forest-home-icon" aria-hidden="true">
    {id === "pet" ? <img src={pet} alt="" style={{ left: 3, top: 3 }} /> :
      id === "projects" ? <>
        <img src={folder} alt="" style={{ left: 3, top: 4 }} />
        <img src={folderLine} alt="" style={{ left: 20, top: 26 }} />
      </> : id === "account" ? <>
        <img src={head} alt="" style={{ left: 13, top: 4 }} />
        <img src={shoulders} alt="" style={{ left: 8, top: 22 }} />
      </> : <>
        <i className="forest-calendar-outline" />
        <img src={calendarLine} alt="" style={{ left: 5, top: 14 }} />
        <img src={calendarPin} alt="" style={{ left: 10, top: 5, transform: "rotate(90deg)" }} />
        <img src={calendarPin} alt="" style={{ left: 24, top: 5, transform: "rotate(90deg)" }} />
        <img src={calendarRow} alt="" style={{ left: 10, top: 22 }} />
        <img src={calendarRow2} alt="" style={{ left: 10, top: 28 }} />
      </>}
  </span>;
}
