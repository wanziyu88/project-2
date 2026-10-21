import { WindowPanel, WindowGlass } from "./WindowPanel";
import { Block, RepeatedBlocks, Rod, ShellRing, usePalette } from "./parts";
export function CaseBase({ stage }: { stage: number }) {
  const p = usePalette();
  return (
    <group name="boxhouse-base">
      <Block
        at={[0, 0.07, 0]}
        size={[6, 0.14, 4.4]}
        color={stage ? p.shell : p.lining}
        radius={0.065}
      />
      {stage === 0 ? (
        <ShellRing y={0.14} height={0.07} color={p.mint} wall={0.06} />
      ) : (
        <>
          <ShellRing y={0.14} height={1.01} color={p.shell} />
          <Block
            at={[0, 0.17, 0]}
            size={[5.72, 0.05, 4.12]}
            color={p.lightWood}
            radius={0.02}
          />
          <RepeatedBlocks
            items={Array.from({ length: 10 }, (_, i) => ({
              at: [-2.57 + i * 0.57, 0.198, 0],
              size: [0.008, 0.004, 4.04],
            }))}
            color="#d4b994"
          />
          <ShellRing
            y={1.11}
            height={0.04}
            width={5.96}
            depth={4.36}
            color={p.mint}
            wall={0.12}
          />
          {[-1.8, 1.8].map((x) => (
            <Rod
              key={x}
              a={[x - 0.22, 1.18, -2.2]}
              b={[x + 0.22, 1.18, -2.2]}
              radius={0.07}
              color={p.brass}
            />
          ))}
          {stage >= 0.6 && (
            <>
              <Block
                at={[-0.43, 0.63, 2.23]}
                size={[0.13, 0.16, 0.09]}
                color={p.brass}
              />
              <Block
                at={[0.43, 0.63, 2.23]}
                size={[0.13, 0.16, 0.09]}
                color={p.brass}
              />
              <Rod
                a={[-0.43, 0.62, 2.28]}
                b={[-0.35, 0.41, 2.38]}
                radius={0.045}
                color={p.wood}
              />
              <Rod
                a={[0.43, 0.62, 2.28]}
                b={[0.35, 0.41, 2.38]}
                radius={0.045}
                color={p.wood}
              />
              <Rod
                a={[-0.35, 0.41, 2.38]}
                b={[0.35, 0.41, 2.38]}
                radius={0.045}
                color={p.wood}
              />
            </>
          )}
          {stage === 1 &&
            [-1, 1].flatMap((x) =>
              [-1, 1].map((z) => (
                <group key={`${x},${z}`}>
                  <Block
                    at={[x * 2.88, 0.2, z * 2.12]}
                    size={[0.2, 0.3, 0.12]}
                    color={p.wood}
                  />
                  <Block
                    at={[x * 2.95, 0.2, z * 2.04]}
                    size={[0.1, 0.3, 0.24]}
                    color={p.wood}
                  />
                </group>
              )),
            )}
        </>
      )}
    </group>
  );
}
// Local coordinates describe the closed lid. The parent rotates around its rear edge.
export function CaseLid({ stage }: { stage: number }) {
  const p = usePalette();
  return (
    <group position={[0, 0, 2.2]} name="boxhouse-lid-shell">
      <ShellRing y={0} height={0.32} color={stage >= 0.6 ? p.shell : p.mint} />
      {stage >= 0.6 && (
        <>
          <WindowPanel
            width={5.96}
            depth={4.36}
            bottom={0.22}
            thickness={0.1}
            color={p.shell}
          />
          <WindowPanel
            width={5.7}
            depth={4.1}
            bottom={0.1875}
            thickness={0.035}
            color={p.lightWood}
          />
          <WindowGlass />
          <ShellRing
            y={0.025}
            height={0.04}
            width={5.94}
            depth={4.34}
            color={p.mint}
            wall={0.1}
          />
          <RepeatedBlocks
            color={p.cream}
            items={[
              { at: [-1.4, 0.17, 0.18], size: [0.1, 0.12, 2.56] },
              { at: [1.16, 0.17, 0.18], size: [0.1, 0.12, 2.56] },
              { at: [-0.12, 0.17, -1.05], size: [2.66, 0.12, 0.1] },
              { at: [-0.12, 0.17, 1.41], size: [2.66, 0.12, 0.1] },
            ]}
          />
          {stage === 1 && (
            <>
              {[-1.38, 1.14].map((x) => (
                <Block
                  key={x}
                  at={[x, 0.09, 0.18]}
                  size={[0.055, 0.09, 2.44]}
                  color={p.cream}
                />
              ))}
              <Block
                at={[-0.12, 0.09, 0.18]}
                size={[0.05, 0.09, 2.42]}
                color={p.cream}
              />
              <Block
                at={[-0.12, 0.09, 0.18]}
                size={[2.5, 0.09, 0.045]}
                color={p.cream}
              />
              <Block
                at={[-0.12, 0.06, -1.1]}
                size={[2.77, 0.23, 0.07]}
                color={p.cream}
              />
            </>
          )}
        </>
      )}
    </group>
  );
}
